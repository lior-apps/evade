import type React from 'react';
import { memo, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  interpolateColor,
  type SharedValue,
  useAnimatedStyle,
  useFrameCallback,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Polygon } from 'react-native-svg';
import {
  PLAYER_COLORS,
  type PlayerColorId,
  type PlayerGlow,
  type PlayerShape,
  type PlayerTrail,
} from '../cosmetics/constants';
import { GAME } from '../game/constants';

interface PlayerProps {
  x: SharedValue<number>;
  y: SharedValue<number>;
  hasShield?: boolean;
  showHitbox?: boolean;
  scale?: number;
  preview?: boolean;
  shape?: PlayerShape;
  colorId?: PlayerColorId;
  trail?: PlayerTrail;
  glow?: PlayerGlow;
}

function usePlayer({
  x,
  y,
  hasShield = false,
  showHitbox = false,
  scale = 1,
  shape = 'circle',
  colorId = 'green',
  glow = 'none',
}: PlayerProps) {
  const colorData = PLAYER_COLORS[colorId];
  const playerColor = colorData.hex;
  const glowColor = colorData.glowHex;
  const shieldPulse = useSharedValue(1);
  const glowPulse = useSharedValue(1);
  const rgbProgress = useSharedValue(0);
  useGlowAnimation(glow, glowPulse, rgbProgress);
  useEffect(() => {
    if (hasShield) {
      shieldPulse.value = withRepeat(withTiming(1.2, { duration: 300 }), -1, true);
    } else {
      shieldPulse.value = 1;
    }
  }, [hasShield, shieldPulse]);
  const isEnlarged = scale > 1;
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: x.value - GAME.PLAYER_RADIUS },
      { translateY: y.value - GAME.PLAYER_RADIUS },
      { scale: scale },
    ],
  }));
  const enlargeIndicatorStyle = useAnimatedStyle(() => ({
    opacity: isEnlarged ? 0.3 : 0,
  }));
  const shieldStyle = useAnimatedStyle(() => ({
    transform: [{ scale: shieldPulse.value }],
    opacity: hasShield ? 0.6 : 0,
  }));
  const glowStyle = useAnimatedStyle(() => {
    if (glow === 'rgb') {
      const color = interpolateColor(
        rgbProgress.value,
        [0, 0.33, 0.66, 1],
        ['rgba(255,0,0,0.4)', 'rgba(0,255,0,0.4)', 'rgba(0,0,255,0.4)', 'rgba(255,0,0,0.4)'],
      );
      return {
        backgroundColor: color,
        transform: [{ scale: glowPulse.value }],
      };
    }
    return {
      backgroundColor: glowColor,
      transform: [{ scale: glowPulse.value }],
    };
  });
  const renderShape = createPlayerShape(playerColor, shape);
  return {
    animatedStyle,
    hasShield,
    shieldStyle,
    isEnlarged,
    enlargeIndicatorStyle,
    glow,
    glowStyle,
    renderShape,
    showHitbox,
  };
}

export const Player: React.FC<PlayerProps> = (props) => {
  const context = usePlayer(props);
  const {
    animatedStyle,
    hasShield,
    shieldStyle,
    isEnlarged,
    enlargeIndicatorStyle,
    glow,
    glowStyle,
    renderShape,
    showHitbox,
  } = context;

  return (
    <>
      {props.trail && props.trail !== 'none' && <Trail {...props} trail={props.trail} />}
      <Animated.View style={[styles.container, animatedStyle]}>
        {/* Shield */}
        {hasShield && <Animated.View style={[styles.shield, shieldStyle]} />}
        {/* Enlarge indicator */}
        {isEnlarged && <Animated.View style={[styles.enlargeIndicator, enlargeIndicatorStyle]} />}
        {/* Glow */}
        {glow !== 'none' && <Animated.View style={[styles.glow, glowStyle]} />}
        {/* Player shape */}
        {renderShape()}
        {showHitbox && <View pointerEvents="none" style={styles.hitbox} />}
      </Animated.View>
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    width: GAME.PLAYER_RADIUS * 2,
    height: GAME.PLAYER_RADIUS * 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  hitbox: {
    position: 'absolute',
    width: GAME.PLAYER_RADIUS * 2,
    height: GAME.PLAYER_RADIUS * 2,
    borderRadius: GAME.PLAYER_RADIUS,
    borderWidth: 1,
    borderColor: '#00ffff',
  },
  shield: {
    position: 'absolute',
    width: GAME.PLAYER_RADIUS * 3,
    height: GAME.PLAYER_RADIUS * 3,
    borderRadius: GAME.PLAYER_RADIUS * 1.5,
    borderWidth: 4,
    borderColor: '#44ff44',
    backgroundColor: 'rgba(68, 255, 68, 0.2)',
  },
  enlargeIndicator: {
    position: 'absolute',
    width: GAME.PLAYER_RADIUS * 2.2,
    height: GAME.PLAYER_RADIUS * 2.2,
    borderRadius: GAME.PLAYER_RADIUS * 1.1,
    borderWidth: 3,
    borderColor: '#ff4444',
    backgroundColor: 'rgba(255, 68, 68, 0.15)',
  },
  glow: {
    position: 'absolute',
    width: GAME.PLAYER_RADIUS * 2.5,
    height: GAME.PLAYER_RADIUS * 2.5,
    borderRadius: GAME.PLAYER_RADIUS * 1.25,
  },
  circle: {
    borderRadius: GAME.PLAYER_RADIUS,
  },
  square: {
    borderRadius: 6,
  },
  triangleContainer: {
    width: GAME.PLAYER_RADIUS * 2,
    height: GAME.PLAYER_RADIUS * 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  triangle: {
    width: 0,
    height: 0,
    backgroundColor: 'transparent',
    borderStyle: 'solid',
    borderLeftWidth: GAME.PLAYER_RADIUS,
    borderRightWidth: GAME.PLAYER_RADIUS,
    borderBottomWidth: GAME.PLAYER_RADIUS * 1.7,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
  },
});

function createPlayerShape(playerColor: string, shape: PlayerShape) {
  return () => {
    const baseStyle = {
      width: GAME.PLAYER_RADIUS * 2,
      height: GAME.PLAYER_RADIUS * 2,
      backgroundColor: playerColor,
    };

    switch (shape) {
      case 'square':
        return <View style={[baseStyle, styles.square]} />;
      case 'triangle':
        return (
          <View style={styles.triangleContainer}>
            <View style={[styles.triangle, { borderBottomColor: playerColor }]} />
          </View>
        );
      case 'hexagon':
      case 'star':
        return (
          <Svg width={baseStyle.width} height={baseStyle.height} viewBox="0 0 100 100">
            <Polygon
              fill={playerColor}
              points={
                shape === 'hexagon'
                  ? '50,0 93,25 93,75 50,100 7,75 7,25'
                  : '50,0 64,31 98,35 73,58 79,91 50,75 21,91 27,58 2,35 36,31'
              }
            />
          </Svg>
        );
      default:
        return <View style={[baseStyle, styles.circle]} />;
    }
  };
}

function useGlowAnimation(
  glow: string,
  glowPulse: SharedValue<number>,
  rgbProgress: SharedValue<number>,
) {
  useEffect(() => {
    if (glow === 'pulse') {
      glowPulse.value = withRepeat(
        withTiming(1.3, { duration: 800, easing: Easing.inOut(Easing.ease) }),
        -1,
        true,
      );
    } else if (glow === 'rgb') {
      rgbProgress.value = withRepeat(
        withTiming(1, { duration: 2000, easing: Easing.linear }),
        -1,
        false,
      );
    } else if (glow === 'constant') {
      glowPulse.value = 1.2;
    } else {
      glowPulse.value = 1;
    }
  }, [glow, glowPulse, rgbProgress]);
}

const samples = [6, 5, 4, 3, 2, 1];
const rainbow = ['#ff4055', '#ffa629', '#ffeb3b', '#45ee83', '#38baff', '#aa64ff'];
const fire = ['#fff7a3', '#ffc628', '#ff911b', '#ff5b14', '#ff3512', '#f02000'];

type TrailKind = Exclude<PlayerTrail, 'none'>;
type Point = { x: number; y: number };

const Trail = memo(function Trail({
  x,
  y,
  trail,
  shape = 'circle',
  colorId = 'green',
  preview,
}: PlayerProps & { trail: TrailKind }) {
  const history = useSharedValue<Point[]>(
    preview
      ? [1, 2, 3, 4, 5, 6].map((step) => ({
          x: GAME.PLAYER_RADIUS - step * 17,
          y: GAME.PLAYER_RADIUS + step * 6,
        }))
      : [],
  );
  const last = useSharedValue<Point | null>(null);
  const sampledAt = useSharedValue(0);
  useFrameCallback(({ timestamp }) => {
    if (timestamp - sampledAt.value < 32) return;
    sampledAt.value = timestamp;
    const point = last.value;
    if (point && point.x === x.value && point.y === y.value) {
      if (history.value.length) history.value = history.value.slice(0, -1);
      return;
    }
    if (point) history.value = [point, ...history.value.slice(0, 5)];
    last.value = { x: x.value, y: y.value };
  }, !preview);

  const color = PLAYER_COLORS[colorId].hex;
  return samples.map((step) => (
    <TrailMark key={step} history={history} step={step} trail={trail}>
      {trail === 'ghost' ? (
        createPlayerShape(color, shape)()
      ) : (
        <View
          style={[
            StyleSheet.absoluteFill,
            { borderRadius: GAME.PLAYER_RADIUS, backgroundColor: trailColor(trail, step, color) },
          ]}
        />
      )}
    </TrailMark>
  ));
});

function trailColor(trail: TrailKind, step: number, color: string) {
  if (trail === 'rainbow') return rainbow[step - 1];
  if (trail === 'fire') return fire[step - 1];
  return color;
}

function TrailMark({
  history,
  step,
  trail,
  children,
}: {
  history: SharedValue<Point[]>;
  step: number;
  trail: TrailKind;
  children: React.ReactNode;
}) {
  const particle = trail === 'particle';
  const opacity = (trail === 'ghost' ? 0.52 : 1) * (1 - step * 0.11);
  const scale = particle ? 0.24 - step * 0.022 : 0.94 - step * 0.11;
  const scatter = particle ? 12 * (-1) ** step : 0;
  const position = useAnimatedStyle(() => {
    const point = history.value[step - 1];
    return {
      opacity: point ? opacity : 0,
      transform: [
        { translateX: (point?.x ?? 0) - GAME.PLAYER_RADIUS },
        { translateY: (point?.y ?? 0) - GAME.PLAYER_RADIUS + scatter },
        { scale },
      ],
    };
  });
  return (
    <Animated.View pointerEvents="none" style={[styles.container, position]}>
      {children}
    </Animated.View>
  );
}
