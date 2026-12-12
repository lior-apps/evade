import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

// Runtime feature flags, editable from the Debug screen.
export interface FeatureFlags {
  debugMode: boolean;
  godMode: boolean; // collisions never end the run
  showHitboxes: boolean; // outline collision radii
  analyticsConsole: boolean; // echo every analytics event to console + debug log
  adsEnabled: boolean;
  enemySpeedMultiplier: number; // 0.5 - 3
  startAtSeconds: number; // skip difficulty ahead, 0 - 120
}

export const DEFAULT_FLAGS: FeatureFlags = {
  debugMode: __DEV__,
  godMode: false,
  showHitboxes: false,
  analyticsConsole: __DEV__,
  adsEnabled: true,
  enemySpeedMultiplier: 1,
  startAtSeconds: 0,
};

interface FeatureFlagState extends FeatureFlags {
  setFlag: <K extends keyof FeatureFlags>(key: K, value: FeatureFlags[K]) => void;
  resetFlags: () => void;
}

export const useFeatureFlags = create<FeatureFlagState>()(
  persist(
    (set) => ({
      ...DEFAULT_FLAGS,
      setFlag: (key, value) => set((state) => ({ ...state, [key]: value })),
      resetFlags: () => set(DEFAULT_FLAGS),
    }),
    { name: 'evade-feature-flags', storage: createJSONStorage(() => AsyncStorage) },
  ),
);

// Non-React read for the game loop / analytics.
export const getFlags = (): FeatureFlags => useFeatureFlags.getState();
