import type { SpeedTier } from '../game/types';
import { warn } from '../utils/diagnostics';
import { debugProvider } from './debug';
import { firebaseProvider } from './firebase';
import { getOrCreateUserId } from './identity';
import { type AnalyticsProps, createFanout } from './provider';
import type {
  AdFailedParams,
  AdShownParams,
  AppOpenedParams,
  BoosterCollectedParams,
  ContinueUsedParams,
  GameEndedParams,
  GameStartedParams,
  IapCompletedParams,
  IapFailedParams,
  IapInitiatedParams,
  ItemPreviewedParams,
  ItemPurchasedParams,
  SessionEndedParams,
  SettingChangedParams,
  ShardsChangedParams,
  ShopCategoryViewedParams,
} from './types';

const providers = [firebaseProvider, debugProvider];
let fanout: ReturnType<typeof createFanout> | undefined;
const dispatch: ReturnType<typeof createFanout> = (...operation) => {
  fanout ??= createFanout(providers);
  return fanout(...operation);
};
export const identify = (userId: string, traits: AnalyticsProps = {}) =>
  dispatch('identify', userId, traits);
export const setUserProperties = (props: AnalyticsProps) => dispatch('setUserProperties', props);
export const resetAnalytics = () => dispatch('reset');
export const trackScreen = (name: string, props: AnalyticsProps = {}) =>
  dispatch('screen', name, props);

/** Debug (.dev) vs Release; both report to the same Firebase app. */
export const BUILD_VARIANT = __DEV__ ? 'dev' : 'release';

export async function initAnalytics(): Promise<void> {
  try {
    // Before the first event so Debug and Release can be filtered in the shared Firebase project.
    await setUserProperties({ build_variant: BUILD_VARIANT });
    await identify(await getOrCreateUserId());
  } catch (error) {
    warn('[Analytics] Identity unavailable', error);
  }
}

// Session Events
export function trackAppOpened(params: AppOpenedParams): void {
  void dispatch('track', 'app_opened', { ...params });
}

export function trackSessionEnded(params: SessionEndedParams): void {
  void dispatch('track', 'session_ended', { ...params });
}

// Gameplay Events
export function trackGameStarted(params: GameStartedParams): void {
  void dispatch('track', 'game_started', { ...params });
}

export function trackGameEnded(params: GameEndedParams): void {
  void dispatch('track', 'game_ended', { ...params });
}

export function trackContinueUsed(params: ContinueUsedParams): void {
  void dispatch('track', 'continue_used', { ...params });
}

export function trackBoosterCollected(params: BoosterCollectedParams): void {
  void dispatch('track', 'booster_collected', { ...params });
}

// Monetization Events
export function trackAdShown(params: AdShownParams): void {
  void dispatch('track', 'ad_shown', { ...params });
}

export function trackAdFailed(params: AdFailedParams): void {
  void dispatch('track', 'ad_failed', { ...params });
}

export function trackIapInitiated(params: IapInitiatedParams): void {
  void dispatch('track', 'iap_initiated', { ...params });
}

export function trackIapCompleted(params: IapCompletedParams): void {
  void dispatch('track', 'iap_completed', { ...params });
}

export function trackIapFailed(params: IapFailedParams): void {
  void dispatch('track', 'iap_failed', { ...params });
}

export function trackShardsChanged(params: ShardsChangedParams): void {
  void dispatch('track', 'diamonds_changed', { ...params });
}

// Shop Events
export function trackShopCategoryViewed(params: ShopCategoryViewedParams): void {
  void dispatch('track', 'shop_category_viewed', { ...params });
}

export function trackItemPreviewed(params: ItemPreviewedParams): void {
  void dispatch('track', 'item_previewed', { ...params });
}

export function trackItemPurchased(params: ItemPurchasedParams): void {
  void dispatch('track', 'item_purchased', { ...params });
}

// Settings Events
export function trackSettingChanged(params: SettingChangedParams): void {
  void dispatch('track', 'setting_changed', { ...params });
}

export const trackAppBackgrounded = () => {
  void dispatch('track', 'app_backgrounded', {});
};
export const trackAppForegrounded = () => {
  void dispatch('track', 'app_foregrounded', {});
};
export const trackTutorialStarted = () => {
  void dispatch('track', 'tutorial_started', {});
};
export const trackTutorialStepViewed = (params: { step: number; step_name: string }) => {
  void dispatch('track', 'tutorial_step_viewed', params);
};
export const trackTutorialCompleted = () => {
  void dispatch('track', 'tutorial_completed', {});
};
export const trackTutorialSkipped = (params: { step: number }) => {
  void dispatch('track', 'tutorial_skipped', params);
};
export const trackCloseDodge = (params: { enemy_tier: SpeedTier }) => {
  void dispatch('track', 'close_dodge', params);
};
export const trackDebuffCollected = (params: { debuff_type: 'enlarge' }) => {
  void dispatch('track', 'debuff_collected', params);
};
export const trackContinueOffered = (params: { score_at_continue: number }) => {
  void dispatch('track', 'continue_offered', params);
};
export const trackContinueDeclined = (params: { score_at_continue: number }) => {
  void dispatch('track', 'continue_declined', params);
};
export const trackAdRequested = (params: AdShownParams) => {
  void dispatch('track', 'ad_requested', { ...params });
};
export const trackItemEquipped = (params: { item_id: string; category: string }) => {
  void dispatch('track', 'item_equipped', params);
};
export const trackDiamondSheetOpened = () => {
  void dispatch('track', 'diamond_sheet_opened', {});
};
export const trackSoundtrackChanged = (params: { old_value: string; new_value: string }) => {
  void dispatch('track', 'soundtrack_changed', params);
};
export const trackLeaderboardOpened = (params: { success: boolean }) => {
  void dispatch('track', 'leaderboard_opened', params);
};
export const trackGameCenterSignIn = (params: { success: boolean }) => {
  void dispatch('track', 'game_center_sign_in', params);
};
export const trackFeatureFlagChanged = (params: {
  flag: string;
  old_value: string | number | boolean;
  new_value: string | number | boolean;
}) => {
  void dispatch('track', 'feature_flag_changed', params);
};

export const trackTaskComplete = () => {
  void dispatch('track', 'task_complete', { task: 'run' });
};
export const trackPaywallView = (source: string, variant: string) => {
  void dispatch('track', 'paywall_view', { source, variant });
};
export const trackRewardedUnlock = (feature: string) => {
  void dispatch('track', 'rewarded_unlock', { feature });
};
export const trackShare = (method: string, content_type: string) => {
  void dispatch('track', 'share', { method, content_type });
};
export const trackRatingPrompt = () => {
  void dispatch('track', 'rating_prompt', {});
};
