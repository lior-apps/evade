import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { DEFAULT_SOUNDTRACK, type SoundtrackId } from '../audio/soundtracks';
import type { AppearanceMode } from '../const/colors';
import type { Handedness } from '../game/types';

interface SettingsState {
  appearance: AppearanceMode;
  setAppearance: (appearance: AppearanceMode) => void;
  handedness: Handedness;
  musicEnabled: boolean;
  soundtrack: SoundtrackId;
  sfxEnabled: boolean;
  hapticsEnabled: boolean;
  hasSeenTutorial: boolean;
  shakeFeedbackEnabled: boolean;
  trackingExplained: boolean;
  trackingDeferred: boolean;
  setHandedness: (handedness: Handedness) => void;
  setMusicEnabled: (enabled: boolean) => void;
  setSoundtrack: (soundtrack: SoundtrackId) => void;
  setSfxEnabled: (enabled: boolean) => void;
  setHapticsEnabled: (enabled: boolean) => void;
  setHasSeenTutorial: (seen: boolean) => void;
  setShakeFeedbackEnabled: (enabled: boolean) => void;
  setTrackingExplained: (explained: boolean) => void;
  reset: () => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      appearance: 'dark',
      handedness: 'right',
      musicEnabled: true,
      soundtrack: DEFAULT_SOUNDTRACK,
      sfxEnabled: true,
      hapticsEnabled: true,
      hasSeenTutorial: false,
      shakeFeedbackEnabled: true,
      trackingExplained: false,
      trackingDeferred: false,
      setAppearance: (appearance) => set({ appearance }),
      setHandedness: (handedness) => set({ handedness }),
      setMusicEnabled: (musicEnabled) => set({ musicEnabled }),
      setSoundtrack: (soundtrack) => set({ soundtrack }),
      setSfxEnabled: (sfxEnabled) => set({ sfxEnabled }),
      setHapticsEnabled: (hapticsEnabled) => set({ hapticsEnabled }),
      setHasSeenTutorial: (hasSeenTutorial) => set({ hasSeenTutorial }),
      setShakeFeedbackEnabled: (shakeFeedbackEnabled) => set({ shakeFeedbackEnabled }),
      setTrackingExplained: (trackingExplained) =>
        set({ trackingExplained, trackingDeferred: false }),
      reset: () =>
        set({
          appearance: 'dark',
          handedness: 'right',
          musicEnabled: true,
          soundtrack: DEFAULT_SOUNDTRACK,
          sfxEnabled: true,
          hapticsEnabled: true,
          hasSeenTutorial: false,
        }),
    }),
    {
      name: 'evade-settings',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
