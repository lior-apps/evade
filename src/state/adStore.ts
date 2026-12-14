import { mayShowInterstitial } from '@lior-apps/app-kit';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { getRemoteFlags } from '../config/flags';

interface AdState {
  policy: {
    sessions: number;
    runs: number;
    day: string;
    shown: number;
    lastShown: number;
    ratingRequested: boolean;
  };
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
      policy: { sessions: 0, runs: 0, day: '', shown: 0, lastShown: 0, ratingRequested: false },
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
        const { policy, adsRemoved, watchedRewardedThisRun } = get();
        if (!useAdStore.persist.hasHydrated() || watchedRewardedThisRun) return false;
        // Kit FFI timestamps are whole seconds. Floor elapsed ms so a 89.999s gap
        // stays under a 90s interval instead of truncating both clocks into equality.
        const nowMs = Date.now();
        const nowS = Math.floor(nowMs / 1000);
        const lastS = policy.lastShown ? nowS - Math.floor((nowMs - policy.lastShown) / 1000) : 0;
        return mayShowInterstitial(
          {
            flags: getRemoteFlags(),
            session: policy.sessions ?? 1,
            tasks_completed: policy.runs,
            entitlement: { remove_ads: adsRemoved, pro: false },
            interstitials_shown_s: Array<number>(policy.shown).fill(lastS),
            last_full_screen_s: lastS || null,
            milestone_on_current_task: false,
          },
          nowS,
          0,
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
