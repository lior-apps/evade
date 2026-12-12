import React from 'react';
import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Polygon } from 'react-native-svg';
import { useColors } from '../const/colors';
import { ENEMY_THEMES, type EnemyTheme } from '../cosmetics/constants';
import { GAME } from '../game/constants';
import type { EnemyShape, SpeedTier } from '../game/types';

const DEFAULT_SHAPES = { slow: 'circle', medium: 'diamond', fast: 'triangle' } as const;
const POLYGON_SIDES = {
  circle: 4,
  square: 4,
  diamond: 4,
  triangle: 3,
  hexagon: 6,
  star: 10,
} as const;

interface EnemyProps {
  x: number;
  y: number;
  speedTier: SpeedTier;
  ttlPercent: number;
  shape?: EnemyShape;
  colorVariant?: number;
  showHitbox?: boolean;
  isNew?: boolean;
  theme?: EnemyTheme;
  outline?: boolean;
}

export function getTTLColor(ttlPercent: number, baseColor: string): string {
  const clampedTTL = Math.max(0, Math.min(1, ttlPercent));

  // Parse base color
  const hex = baseColor.replace('#', '');
  const r = parseInt(hex.substring(0, 2), 16);
  const g = parseInt(hex.substring(2, 4), 16);
  const b = parseInt(hex.substring(4, 6), 16);

  // Fade towards yellow as TTL decreases
  const fadeR = r;
  const fadeG = Math.min(255, g + Math.round((1 - clampedTTL) * (200 - g)));
  const fadeB = Math.round(b * clampedTTL);

  return `rgb(${fadeR}, ${fadeG}, ${fadeB})`;
}

export const Enemy: React.FC<EnemyProps> = ({
  x,
  y,
  speedTier,
  ttlPercent,
  shape = DEFAULT_SHAPES[speedTier],
  colorVariant = 0,
  showHitbox = false,
  isNew = false,
  theme = 'classic',
  outline = false,
}) => {
  const colors = useColors();
  const themeData = ENEMY_THEMES[theme];
  const fadeIn = useSharedValue(isNew ? 0 : 1);

  React.useEffect(() => {
    if (isNew) {
      fadeIn.value = withTiming(1, { duration: 200 });
    }
  }, [isNew, fadeIn]);

  const palette = themeData.colors.palette;
  const shapeOffset = ['circle', 'hexagon', 'square', 'diamond', 'triangle', 'star'].indexOf(shape);
  const baseColor = palette[(shapeOffset + colorVariant) % palette.length] ?? colors.danger;
  const color = outline ? colors.danger : getTTLColor(ttlPercent, baseColor);
  const fadeOut = ttlPercent < 0.025 ? ttlPercent / 0.025 : 1;

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: x - GAME.ENEMY_RADIUS }, { translateY: y - GAME.ENEMY_RADIUS }],
    opacity: fadeIn.value * fadeOut,
  }));

  const r = GAME.ENEMY_RADIUS;
  const sides = POLYGON_SIDES[shape];
  const rotation = shape === 'square' ? Math.PI / 4 : -Math.PI / 2;
  const points = Array.from({ length: sides }, (_, index) => {
    const radius = shape === 'star' && index % 2 === 1 ? r * 0.45 : r - 1;
    const angle = rotation + (index * Math.PI * 2) / sides;
    return `${r + Math.cos(angle) * radius},${r + Math.sin(angle) * radius}`;
  }).join(' ');
  const shapeProps = {
    fill: outline ? 'none' : color,
    stroke: outline ? color : colors.outline,
    strokeWidth: outline ? 2 : 1.5,
  };

  return (
    <Animated.View style={[styles.enemyBase, animatedStyle]} pointerEvents="none">
      <Svg width={r * 2} height={r * 2}>
        {shape === 'circle' ? (
          <Circle cx={r} cy={r} r={r - 1} {...shapeProps} />
        ) : (
          <Polygon points={points} {...shapeProps} />
        )}
        {showHitbox && (
          <Circle cx={r} cy={r} r={r - 0.5} fill="none" stroke="#00ffff" strokeWidth={1} />
        )}
      </Svg>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  enemyBase: {
    position: 'absolute',
    width: GAME.ENEMY_RADIUS * 2,
    height: GAME.ENEMY_RADIUS * 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
