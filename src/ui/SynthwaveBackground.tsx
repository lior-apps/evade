import type React from 'react';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  type SharedValue,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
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
  const reducedMotion = useReducedMotion();
  useEffect(() => {
    if (showHazards && !reducedMotion)
      drift.value = withRepeat(withTiming(24, { duration: 6500 }), -1, true);
    return () => cancelAnimation(drift);
  }, [showHazards, drift, reducedMotion]);
  const motion = useAnimatedStyle(() => ({ transform: [{ translateY: drift.value }] }));
  return (
    <View style={styles.background} pointerEvents="none" accessible={false} aria-hidden>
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
