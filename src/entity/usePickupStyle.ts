import { useEffect } from 'react';
import {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
export function usePickupStyle(
  x: number,
  y: number,
  radius: number,
  ttlPercent: number,
  isNew: boolean,
) {
  const fadeIn = useSharedValue(isNew ? 0 : 1);
  const pulse = useSharedValue(1);

  useEffect(() => {
    if (isNew) {
      fadeIn.value = withTiming(1, { duration: 200 });
    }
    pulse.value = withRepeat(
      withSequence(withTiming(1.1, { duration: 400 }), withTiming(1, { duration: 400 })),
      -1,
      true,
    );
  }, [fadeIn, isNew, pulse]);

  const fadeOut = ttlPercent < 0.04 ? ttlPercent / 0.04 : 1;

  return useAnimatedStyle(() => ({
    transform: [{ translateX: x - radius }, { translateY: y - radius }, { scale: pulse.value }],
    opacity: fadeIn.value * fadeOut,
  }));
}
