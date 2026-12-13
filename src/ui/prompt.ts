import { create } from 'zustand';
import { themed } from '../const/colors';
export const createPrompt = () =>
  create<{
    visible: boolean;
    open: () => void;
    close: () => void;
  }>((set) => ({
    visible: false,
    open: () => set({ visible: true }),
    close: () => set({ visible: false }),
  }));

export const usePromptStyles = themed((colors) => ({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.scrim,
    padding: 24,
  },
  sheet: {
    width: '100%',
    maxWidth: 420,
    maxHeight: '100%',
    flexGrow: 0,
    padding: 24,
    backgroundColor: colors.backgroundDeep,
    borderWidth: 1,
    borderColor: colors.gridLines,
  },
  title: { color: colors.accent, fontSize: 28, fontFamily: 'HazardDisplay' },
  body: { color: colors.textPrimary, fontSize: 16, lineHeight: 22 },
}));
