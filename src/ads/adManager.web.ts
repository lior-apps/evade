// No web ad provider is configured; never grant rewards for simulated ads.
export const adManager = {
  privacyOptionsRequired: false,
  async showPrivacyOptions(): Promise<void> {},
  async initialize(): Promise<void> {},
  async showInterstitial(_placement?: string, _onShown?: () => void): Promise<boolean> {
    return false;
  },
  async showRewarded(_onRewarded: () => void, _placement?: string): Promise<boolean> {
    return false;
  },
  isInterstitialReady(): boolean {
    return false;
  },
  isRewardedReady(): boolean {
    return false;
  },
  setAdsRemoved(_removed: boolean): void {},
  destroy(): void {},
};
