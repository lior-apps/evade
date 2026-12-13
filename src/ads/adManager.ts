import { Ads } from '@lior-apps/app-kit/react-native';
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

class AdManager {
  private rewardedPlacement?: AdPlacement;
  private readonly ads = new Ads({
    platform: Platform.OS,
    units: AD_UNIT_IDS,
    publisherId: 'ca-app-pub-4529248472834919',
    testing: __DEV__,
    disabled: isUITest() || isWeb || isExpoGo,
    // Preload both formats. Check live flags at presentation time.
    enabled: (kind) => kind !== 'banner',
    onRequest: (ad_type) => trackAdRequested({ ad_type, placement: 'preload' }),
    onError: (ad_type, error) => {
      const placement = (ad_type === 'rewarded' && this.rewardedPlacement) || 'preload';
      const fallback = placement === 'preload' ? 'Ad load failed' : 'Ad show failed';
      trackAdFailed({
        ad_type,
        placement,
        error: error instanceof Error ? error.message : fallback,
      });
      warn('Ad error:', error);
    },
  });

  async initialize(): Promise<void> {
    if (await this.ads.initialize()) this.preload();
  }

  private preload(): void {
    void this.ads.preloadInterstitial();
    void this.ads.preloadRewarded();
  }

  async showInterstitial(
    placement: AdPlacement = 'game_over',
    onShown: () => void = () => {},
  ): Promise<boolean> {
    trackAdRequested({ ad_type: 'interstitial', placement });
    if (
      placement !== 'game_over' ||
      !getRemoteFlags().ads_interstitial_enabled ||
      !getFlags().adsEnabled ||
      !this.isInterstitialReady()
    ) {
      trackAdFailed({ ad_type: 'interstitial', placement, error: 'Ad unavailable' });
      return false;
    }
    return this.ads.showInterstitial(() => {
      onShown();
      trackAdShown({ ad_type: 'interstitial', placement });
    });
  }

  async showRewarded(
    onRewarded: () => void,
    placement: AdPlacement = 'continue',
  ): Promise<boolean> {
    trackAdRequested({ ad_type: 'rewarded', placement });
    if (!getFlags().adsEnabled || !this.isRewardedReady()) {
      trackAdFailed({ ad_type: 'rewarded', placement, error: 'Ad unavailable' });
      return false;
    }
    trackAdShown({ ad_type: 'rewarded', placement });
    this.rewardedPlacement = placement;
    try {
      return await this.ads.showRewarded(() => {
        onRewarded();
        trackRewardedUnlock(placement);
      });
    } finally {
      this.rewardedPlacement = undefined;
    }
  }

  get privacyOptionsRequired(): boolean {
    return this.ads.privacyOptionsRequired;
  }

  async showPrivacyOptions(): Promise<void> {
    await this.ads.showPrivacyOptions();
    this.preload();
  }

  isInterstitialReady(): boolean {
    return this.ads.isInterstitialReady();
  }

  isRewardedReady(): boolean {
    return getRemoteFlags().ads_rewarded_enabled && this.ads.isRewardedReady();
  }

  setAdsRemoved(removed: boolean): void {
    void this.ads.setAdsRemoved(removed);
  }

  destroy(): void {
    void this.ads.destroy();
  }
}

export const adManager = new AdManager();
