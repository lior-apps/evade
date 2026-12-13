import type React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { pickup } from '../const/colors';
import { GAME } from '../game/constants';
import type { BoosterType } from '../game/types';
import { usePickupStyle } from './usePickupStyle';

interface BoosterProps {
  x: number;
  y: number;
  type: BoosterType;
  ttlPercent: number;
  isNew?: boolean;
}

const BOOSTER_COLOR = pickup.booster;

export const Booster: React.FC<BoosterProps> = ({ x, y, type, ttlPercent, isNew = false }) => {
  const animatedStyle = usePickupStyle(x, y, GAME.BOOSTER_RADIUS, ttlPercent, isNew);
  const renderIcon = () => {
    switch (type) {
      case 'plus':
        // Bold plus sign made with views
        return (
          <View style={styles.plusContainer}>
            <View style={styles.plusHorizontal} />
            <View style={styles.plusVertical} />
          </View>
        );
      case 'shield':
        // Shield shape using nested views
        return (
          <View style={styles.shieldContainer}>
            <View style={styles.shieldOuter}>
              <View style={styles.shieldInner} />
            </View>
          </View>
        );
      case 'multiplier':
        // Clear "x3" text
        return (
          <Text allowFontScaling={false} style={styles.multiplierText}>
            x3
          </Text>
        );
    }
  };

  return (
    <Animated.View style={[styles.container, animatedStyle]}>
      <View style={styles.boosterShape}>
        <View style={styles.iconContainer}>{renderIcon()}</View>
      </View>
    </Animated.View>
  );
};

const size = GAME.BOOSTER_RADIUS * 2;

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    width: size,
    height: size,
    justifyContent: 'center',
    alignItems: 'center',
  },
  boosterShape: {
    width: size,
    height: size,
    backgroundColor: BOOSTER_COLOR,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconContainer: {
    position: 'absolute',
    justifyContent: 'center',
    alignItems: 'center',
  },
  // Plus icon
  plusContainer: {
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  plusHorizontal: {
    position: 'absolute',
    width: 20,
    height: 6,
    backgroundColor: pickup.ink,
    borderRadius: 2,
  },
  plusVertical: {
    position: 'absolute',
    width: 6,
    height: 20,
    backgroundColor: pickup.ink,
    borderRadius: 2,
  },
  // Shield icon
  shieldContainer: {
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  shieldOuter: {
    width: 20,
    height: 24,
    backgroundColor: pickup.ink,
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
    borderBottomLeftRadius: 4,
    borderBottomRightRadius: 4,
    justifyContent: 'center',
    alignItems: 'center',
    transform: [{ scaleY: 0.9 }],
  },
  shieldInner: {
    width: 12,
    height: 14,
    backgroundColor: BOOSTER_COLOR,
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
    borderBottomLeftRadius: 2,
    borderBottomRightRadius: 2,
    marginTop: -2,
  },
  // Multiplier text
  multiplierText: {
    fontSize: 18,
    fontWeight: '900',
    color: pickup.ink,
    textAlign: 'center',
    letterSpacing: -1,
  },
});
