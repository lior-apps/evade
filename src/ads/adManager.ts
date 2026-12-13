import { requestTrackingPermissionsAsync } from 'expo-tracking-transparency';
import { Platform } from 'react-native';
import {
  type AdPlacement,
  trackAdFailed,
  trackAdRequested,
  trackAdShown,
  trackRewardedUnlock,
} from '../analytics';
import { getRemoteFlags, isUITest } from '../config/flags';
import { getFlags } from '../state/featureFlagStore';
import { warn } from '../utils/diagnostics';
import { isExpoGo, isWeb } from '../utils/environment';
import { AD_UNIT_IDS } from './constants';

// Import only the SDK features used here so release bundles exclude its test-ID catalog.
const Ads: Pick<
  typeof import('react-native-google-mobile-ads'),
  'default'
> = require('react-native-google-mobile-ads/src/MobileAds');
const Consent: Pick<
  typeof import('react-native-google-mobile-ads'),
  'AdsConsent'
> = require('react-native-google-mobile-ads/src/AdsConsent');
const {
  InterstitialAd,
}: Pick<
  typeof import('react-native-google-mobile-ads'),
  'InterstitialAd'
> = require('react-native-google-mobile-ads/src/ads/InterstitialAd');
const {
  RewardedAd,
}: Pick<
  typeof import('react-native-google-mobile-ads'),
  'RewardedAd'
> = require('react-native-google-mobile-ads/src/ads/RewardedAd');
const {
  AdEventType,
}: Pick<
  typeof import('react-native-google-mobile-ads'),
  'AdEventType'
> = require('react-native-google-mobile-ads/src/AdEventType');
const {
  RewardedAdEventType,
}: Pick<
  typeof import('react-native-google-mobile-ads'),
  'RewardedAdEventType'
> = require('react-native-google-mobile-ads/src/RewardedAdEventType');

class AdManager {
  private adsRemoved = false;
  privacyOptionsRequired = false;
  private active = false;
  private interstitial: ReturnType<typeof InterstitialAd.createForAdRequest> | null = null;
  private rewarded: ReturnType<typeof RewardedAd.createForAdRequest> | null = null;
  private isInterstitialLoaded = false;
  private isRewardedLoaded = false;
  private showingRewarded = false;
  private showingInterstitial = false;
  private interstitialUnsubscribers: (() => void)[] = [];
  private rewardedUnsubscribers: (() => void)[] = [];

  async initialize(): Promise<void> {
    if (
      isUITest() ||
      this.adsRemoved ||
      isWeb ||
      isExpoGo ||
      (!AD_UNIT_IDS.interstitial && !AD_UNIT_IDS.rewarded)
    )
      return;
    this.active = true;
    const consent = await Consent.AdsConsent.gatherConsent();
    this.privacyOptionsRequired = String(consent.privacyOptionsRequirementStatus) === 'REQUIRED';
    if (!consent.canRequestAds || !this.active || this.adsRemoved) return;
    if (Platform.OS === 'ios') await requestTrackingPermissionsAsync();
    if (!this.active || this.adsRemoved) return;
    await Ads.default().initialize();
    if (!this.active || this.adsRemoved) return;
    this.loadInterstitial();
    this.loadRewarded();
  }

  private cleanupInterstitial(): void {
    this.interstitialUnsubscribers.forEach((unsub) => {
      unsub();
    });
    this.interstitialUnsubscribers = [];
  }

  private cleanupRewarded(): void {
    this.rewardedUnsubscribers.forEach((unsub) => {
      unsub();
    });
    this.rewardedUnsubscribers = [];
  }

  private loadInterstitial(): void {
    this.cleanupInterstitial();
    if (!this.active || this.adsRemoved || !AD_UNIT_IDS.interstitial) return;

    const interstitial = InterstitialAd.createForAdRequest(AD_UNIT_IDS.interstitial, {
      requestNonPersonalizedAdsOnly: true,
    });
    this.interstitial = interstitial;

    this.interstitialUnsubscribers.push(
      interstitial.addAdEventListener(AdEventType.LOADED, () => {
        this.isInterstitialLoaded = true;
      }),
    );

    this.interstitialUnsubscribers.push(
      interstitial.addAdEventListener(AdEventType.CLOSED, () => {
        this.isInterstitialLoaded = false;
        this.loadInterstitial(); // Preload next ad
      }),
    );

    this.interstitialUnsubscribers.push(
      interstitial.addAdEventListener(AdEventType.ERROR, (error: unknown) => {
        trackAdFailed({
          ad_type: 'interstitial',
          placement: 'preload',
          error: error instanceof Error ? error.message : 'Ad load failed',
        });
        warn('Interstitial ad error:', error);
        this.isInterstitialLoaded = false;
      }),
    );

    trackAdRequested({ ad_type: 'interstitial', placement: 'preload' });
    interstitial.load();
  }

  private loadRewarded(): void {
    this.cleanupRewarded();
    if (!this.active || this.adsRemoved || !AD_UNIT_IDS.rewarded) return;

    const rewarded = RewardedAd.createForAdRequest(AD_UNIT_IDS.rewarded, {
      requestNonPersonalizedAdsOnly: true,
    });
    this.rewarded = rewarded;

    this.rewardedUnsubscribers.push(
      rewarded.addAdEventListener(RewardedAdEventType.LOADED, () => {
        this.isRewardedLoaded = true;
      }),
    );

    this.rewardedUnsubscribers.push(
      rewarded.addAdEventListener(AdEventType.CLOSED, () => {
        this.isRewardedLoaded = false;
        this.loadRewarded(); // Preload next ad
      }),
    );

    this.rewardedUnsubscribers.push(
      rewarded.addAdEventListener(AdEventType.ERROR, (error: unknown) => {
        if (!this.showingRewarded)
          trackAdFailed({
            ad_type: 'rewarded',
            placement: 'preload',
            error: error instanceof Error ? error.message : 'Ad load failed',
          });
        warn('Rewarded ad error:', error);
        this.isRewardedLoaded = false;
      }),
    );

    trackAdRequested({ ad_type: 'rewarded', placement: 'preload' });
    rewarded.load();
  }

  async showInterstitial(
    placement: AdPlacement = 'game_over',
    onShown: () => void = () => {},
  ): Promise<boolean> {
    trackAdRequested({ ad_type: 'interstitial', placement });
    if (
      placement !== 'game_over' ||
      this.showingInterstitial ||
      this.showingRewarded ||
      !getRemoteFlags().ads_interstitial_enabled ||
      this.adsRemoved ||
      !getFlags().adsEnabled ||
      !this.active ||
      !this.isInterstitialLoaded ||
      !this.interstitial
    ) {
      trackAdFailed({ ad_type: 'interstitial', placement, error: 'Ad unavailable' });
      return false;
    }

    this.showingInterstitial = true;
    this.isInterstitialLoaded = false;
    const ad = this.interstitial;
    return new Promise((resolve) => {
      let finished = false;
      const cleanup: (() => void)[] = [];
      const finish = (success: boolean) => {
        if (finished) return;
        finished = true;
        this.showingInterstitial = false;
        cleanup.forEach((stop) => {
          stop();
        });
        resolve(success);
      };
      let opened = false;
      cleanup.push(
        ad.addAdEventListener(AdEventType.OPENED, () => {
          if (opened) return;
          opened = true;
          onShown();
          trackAdShown({ ad_type: 'interstitial', placement });
        }),
      );
      cleanup.push(ad.addAdEventListener(AdEventType.CLOSED, () => finish(true)));
      cleanup.push(ad.addAdEventListener(AdEventType.ERROR, () => finish(false)));
      void ad.show().catch(() => finish(false));
    });
  }

  async showRewarded(
    onRewarded: () => void,
    placement: AdPlacement = 'continue',
  ): Promise<boolean> {
    trackAdRequested({ ad_type: 'rewarded', placement });
    if (
      this.showingRewarded ||
      this.showingInterstitial ||
      !getRemoteFlags().ads_rewarded_enabled ||
      this.adsRemoved ||
      !getFlags().adsEnabled ||
      !this.active ||
      !this.isRewardedLoaded ||
      !this.rewarded
    ) {
      trackAdFailed({ ad_type: 'rewarded', placement, error: 'Ad unavailable' });
      return false;
    }

    trackAdShown({ ad_type: 'rewarded', placement });

    this.showingRewarded = true;
    const rewarded = this.rewarded;
    this.isRewardedLoaded = false;
    return new Promise((resolve) => {
      let rewardEarned = false;
      let finished = false;
      const cleanup: (() => void)[] = [];
      const finish = (success: boolean) => {
        if (finished) return;
        finished = true;
        this.showingRewarded = false;
        cleanup.forEach((unsubscribe) => {
          unsubscribe();
        });
        if (success) {
          onRewarded();
          trackRewardedUnlock(placement);
        }
        resolve(success);
      };
      cleanup.push(
        rewarded.addAdEventListener(RewardedAdEventType.EARNED_REWARD, () => {
          rewardEarned = true;
        }),
      );
      cleanup.push(rewarded.addAdEventListener(AdEventType.CLOSED, () => finish(rewardEarned)));
      cleanup.push(
        rewarded.addAdEventListener(AdEventType.ERROR, () => {
          trackAdFailed({ ad_type: 'rewarded', placement, error: 'Ad show failed' });
          finish(false);
        }),
      );
      rewarded.show().catch((error: unknown) => {
        trackAdFailed({
          ad_type: 'rewarded',
          placement,
          error: error instanceof Error ? error.message : 'Ad failed',
        });
        warn('Failed to show rewarded:', error);
        finish(false);
      });
    });
  }

  // Google UMP: users in consent regions must be able to change their ad choices.
  async showPrivacyOptions(): Promise<void> {
    await Consent.AdsConsent.showPrivacyOptionsForm();
  }

  isInterstitialReady(): boolean {
    return this.active && !this.adsRemoved && this.isInterstitialLoaded;
  }

  isRewardedReady(): boolean {
    return (
      getRemoteFlags().ads_rewarded_enabled &&
      this.active &&
      !this.adsRemoved &&
      this.isRewardedLoaded
    );
  }

  setAdsRemoved(removed: boolean): void {
    this.adsRemoved = removed;
    if (removed) this.destroy();
  }

  destroy(): void {
    this.active = false;
    this.cleanupInterstitial();
    this.cleanupRewarded();
    this.interstitial = null;
    this.rewarded = null;
    this.isRewardedLoaded = false;
    this.isInterstitialLoaded = false;
  }
}

export const adManager = new AdManager();
