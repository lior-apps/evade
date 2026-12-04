// No web ad provider is configured; never grant rewards for simulated ads.
export const adManager = {
  async initialize(): Promise<void> {},
  async showInterstitial(): Promise<boolean> {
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
