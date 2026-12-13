import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

/** Shared props for artwork that should stay out of the accessibility tree. */
export const decorative = {
  accessible: false,
  accessibilityElementsHidden: true,
  importantForAccessibility: 'no-hide-descendants',
} as const;

/** Looping motion runs only when the system reduce-motion setting is off. */
export function allowsLoop(reduceMotion: boolean): boolean {
  return !reduceMotion;
}

export function announce(message: string): void {
  if (message.length === 0) return;
  AccessibilityInfo.announceForAccessibility(message);
}

export function useReduceMotion(): boolean {
  const [reduceMotion, setReduceMotion] = useState(false);
  useEffect(() => watchReduceMotion(setReduceMotion), []);
  return reduceMotion;
}

function watchReduceMotion(onChange: (enabled: boolean) => void): () => void {
  let active = true;
  const apply = (enabled: boolean) => {
    if (active) onChange(enabled);
  };
  void AccessibilityInfo.isReduceMotionEnabled()
    .then(apply)
    .catch(() => apply(false));
  const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', apply);
  return () => {
    active = false;
    subscription.remove();
  };
}
