import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { canShowRunAd, EMPTY_RUN_POLICY, type RunPolicy } from '../ads/runPolicy';
import { getRemoteFlags } from '../config/flags';

interface AdState {
  policy: RunPolicy;
  beginSession: () => void;
  hasUsedContinue: boolean;
  watchedRewardedThisRun: boolean;
  adsRemoved: boolean;
  incrementDeathCount: () => void;
  resetRunState: () => void;
  resetSessionState: () => void;
  markAdShown: () => void;
  markRatingRequested: () => void;
  markContinueUsed: () => void;
  markRewardedWatched: () => void;
  setAdsRemoved: (removed: boolean) => void;
  shouldShowInterstitial: () => boolean;
  canUseContinue: () => boolean;
}
export const useAdStore = create<AdState>()(
  persist(
    (set, get) => ({
      policy: { ...EMPTY_RUN_POLICY },
      beginSession: () =>
        set((s) => ({ policy: { ...s.policy, sessions: (s.policy.sessions ?? 0) + 1 } })),
      hasUsedContinue: false,
      watchedRewardedThisRun: false,
      adsRemoved: false,
      incrementDeathCount: () => set((s) => ({ policy: { ...s.policy, runs: s.policy.runs + 1 } })),
      resetRunState: () => set({ hasUsedContinue: false, watchedRewardedThisRun: false }),
      resetSessionState: () => set({ hasUsedContinue: false, watchedRewardedThisRun: false }),
      markAdShown: () =>
        set((s) => {
          const now = Date.now();
          const day = new Date(now).toISOString().slice(0, 10);
          return {
            policy: {
              ...s.policy,
              day,
              shown: (s.policy.day === day ? s.policy.shown : 0) + 1,
              lastShown: now,
            },
          };
        }),
      markRatingRequested: () => set((s) => ({ policy: { ...s.policy, ratingRequested: true } })),
      markContinueUsed: () => set({ hasUsedContinue: true }),
      markRewardedWatched: () => set({ watchedRewardedThisRun: true }),
      setAdsRemoved: (removed) => set({ adsRemoved: removed }),
      shouldShowInterstitial: (): boolean => {
        const s = get();
        return (
          useAdStore.persist.hasHydrated() &&
          !s.adsRemoved &&
          !s.watchedRewardedThisRun &&
          canShowRunAd(s.policy, getRemoteFlags(), Date.now())
        );
      },
      canUseContinue: () => !get().hasUsedContinue,
    }),
    {
      name: 'evade-run-ad-policy',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ policy: s.policy }),
    },
  ),
);
