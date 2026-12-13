import type React from 'react';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { allowsLoop, decorative, useReduceMotion } from '../a11y/reduceMotion';
import { themed } from '../const/colors';
import { Enemy } from '../entity/Enemy';

interface SynthwaveBackgroundProps {
  showStars?: boolean;
  showSun?: boolean;
  showHalos?: boolean;
  sunPosition?: number;
  halosVariant?: 'menu' | 'centered';
  parallaxX?: SharedValue<number>;
  parallaxY?: SharedValue<number>;
  showHazards?: boolean;
}

export const SynthwaveBackground: React.FC<SynthwaveBackgroundProps> = ({
  showHazards = false,
}) => {
  const styles = useStyles();

  const drift = useSharedValue(0);
  const reduceMotion = useReduceMotion();
  useEffect(() => {
    if (showHazards && allowsLoop(reduceMotion))
      drift.value = withRepeat(withTiming(24, { duration: 6500 }), -1, true);
    else drift.value = 0;
    return () => cancelAnimation(drift);
  }, [showHazards, drift, reduceMotion]);
  const motion = useAnimatedStyle(() => ({ transform: [{ translateY: drift.value }] }));
  return (
    <View {...decorative} style={styles.background} pointerEvents="none" aria-hidden>
      {showHazards && (
        <Animated.View style={[StyleSheet.absoluteFill, motion]}>
          <View
            style={{ position: 'absolute', left: '78%', top: '24%', transform: [{ scale: 2.5 }] }}
          >
            <Enemy x={0} y={0} speedTier="fast" ttlPercent={1} />
          </View>
          <View
            style={{ position: 'absolute', left: '24%', top: '42%', transform: [{ scale: 2 }] }}
          >
            <Enemy x={0} y={0} speedTier="medium" ttlPercent={1} />
          </View>
          <View
            style={{ position: 'absolute', left: '68%', top: '60%', transform: [{ scale: 3 }] }}
          >
            <Enemy x={0} y={0} speedTier="slow" ttlPercent={1} />
          </View>
        </Animated.View>
      )}
    </View>
  );
};
const useStyles = themed((colors) => ({
  background: { ...StyleSheet.absoluteFillObject, backgroundColor: colors.backgroundDeep },
}));
