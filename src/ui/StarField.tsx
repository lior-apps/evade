import type React from 'react';
import { useEffect, useMemo } from 'react';
import { StyleSheet, useWindowDimensions } from 'react-native';
import Animated, {
  Easing,
  type SharedValue,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { decorative } from '../a11y/reduceMotion';
import { themed } from '../const/colors';

interface Star {
  id: number;
  x: number;
  y: number;
  size: number;
  opacity: number;
  duration: number;
}

const StarParticle: React.FC<{ star: Star; animate: boolean }> = ({ star, animate }) => {
  const styles = useStyles();
  const opacity = useSharedValue(animate ? star.opacity * 0.3 : star.opacity);

  useEffect(() => {
    if (!animate) {
      opacity.value = star.opacity;
      return;
    }
    opacity.value = withRepeat(
      withTiming(star.opacity, {
        duration: star.duration,
        easing: Easing.inOut(Easing.ease),
      }),
      -1,
      true,
    );
  }, [animate, opacity, star.duration, star.opacity]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      {...decorative}
      style={[
        styles.star,
        {
          left: star.x,
          top: star.y,
          width: star.size,
          height: star.size,
          borderRadius: star.size / 2,
        },
        animatedStyle,
      ]}
    />
  );
};

interface StarFieldProps {
  count?: number;
  parallaxX?: SharedValue<number>;
  parallaxY?: SharedValue<number>;
}

export const StarField: React.FC<StarFieldProps> = ({ count = 50, parallaxX, parallaxY }) => {
  const styles = useStyles();
  const reducedMotion = useReducedMotion();
  const { width, height } = useWindowDimensions();

  const stars = useMemo(() => {
    return Array.from({ length: count }, (_, i) => ({
      id: i,
      x: Math.random() * width,
      y: Math.random() * height,
      size: 1 + Math.random() * 2,
      opacity: 0.3 + Math.random() * 0.7,
      duration: 2000 + Math.random() * 3000,
    }));
  }, [count, width, height]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: reducedMotion
      ? []
      : [
          { translateX: -(parallaxX?.value ?? 0) * 0.3 },
          { translateY: -(parallaxY?.value ?? 0) * 0.3 },
        ],
  }));

  return (
    <Animated.View style={[styles.container, animatedStyle]} pointerEvents="none" {...decorative}>
      {stars.map((star) => (
        <StarParticle key={star.id} star={star} animate={!reducedMotion} />
      ))}
    </Animated.View>
  );
};

const useStyles = themed((colors) => ({
  container: {
    ...StyleSheet.absoluteFillObject,
  },
  star: {
    position: 'absolute',
    backgroundColor: colors.textPrimary,
  },
}));
