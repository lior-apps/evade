import { createContext, useContext } from 'react';
import type { StyleSheet } from 'react-native';

type Scheme = 'dark' | 'light';
export type AppearanceMode = Scheme | 'system';

export function resolveScheme(mode: AppearanceMode, system: Scheme | null | undefined): Scheme {
  return mode === 'light' || (mode === 'system' && system === 'light') ? 'light' : 'dark';
}

export const pickup = { booster: '#44FF44', debuff: '#FF4444', ink: '#000000' };
const signal = { action: '#FFD400', onAction: '#0A0A0B', switchTrack: '#947600' };
export const palettes = {
  dark: {
    ...signal,
    outline: undefined,
    scrim: 'rgba(0,0,0,0.8)',
    backgroundDeep: '#0A0A0B',
    backgroundPanel: '#151516',
    textPrimary: '#EDEDE6',
    textMuted: '#A8A8A1',
    accent: '#FFD400',
    danger: '#FF716A',
    success: '#44FF44',
    gridLines: '#343431',
    pauseOverlay: 'rgba(10,10,11,0.82)',
  },
  light: {
    ...signal,
    outline: '#0A0A0B',
    scrim: 'rgba(10,10,11,0.46)',
    backgroundDeep: '#EDEDE6',
    backgroundPanel: '#E0E0D7',
    textPrimary: '#0A0A0B',
    textMuted: '#494943',
    accent: '#3D3300',
    danger: '#A21B17',
    success: '#07562C',
    gridLines: '#C4C4BA',
    pauseOverlay: 'rgba(237,237,230,0.88)',
  },
};
export const SchemeContext = createContext<Scheme>('dark');
export function useColors() {
  return palettes[useContext(SchemeContext)];
}

export function themed<T extends StyleSheet.NamedStyles<T>>(
  make: (colors: (typeof palettes)[Scheme]) => T,
) {
  const styles = {
    dark: make(palettes.dark),
    light: make(palettes.light),
  };
  return function useThemedStyles() {
    return styles[useContext(SchemeContext)];
  };
}
