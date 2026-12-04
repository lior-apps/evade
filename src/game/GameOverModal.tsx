import type React from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS } from '../const/colors';
import { Enemy } from '../entity/Enemy';
import { ChromeText, GlassButton } from '../ui';
import type { GameOverData } from './GameEngine';

interface GameOverModalProps {
  visible: boolean;
  score: number;
  bestScore: number;
  isNewBest: boolean;
  shardsEarned: number;
  fatalHazard: GameOverData | null;
  onRetry: () => void;
  onMenu: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  visible,
  score,
  bestScore,
  isNewBest,
  shardsEarned,
  fatalHazard,
  onRetry,
  onMenu,
}) => {
  const { t } = useTranslation();
  if (!visible) return null;
  return (
    <View style={styles.overlay}>
      {fatalHazard?.collisionPosition && fatalHazard.enemySpeedTier && (
        <Enemy
          x={fatalHazard.collisionPosition.x}
          y={fatalHazard.collisionPosition.y}
          speedTier={fatalHazard.enemySpeedTier}
          ttlPercent={1}
          outline
        />
      )}
      <SafeAreaView style={styles.content}>
        <GlassButton
          title="×"
          size="large"
          accessibilityLabel={t('common.menu')}
          onPress={onMenu}
          variant="secondary"
          style={styles.menu}
        />
        <View style={styles.score}>
          <ChromeText size={120}>{String(score)}</ChromeText>
          <Text style={styles.best}>BEST {Math.max(bestScore, score)}</Text>
          {isNewBest && <Text style={styles.newBest}>NEW BEST</Text>}
          {shardsEarned > 0 && <Text style={styles.shards}>+{shardsEarned} 💎</Text>}
        </View>
        <GlassButton title={t('common.retry')} onPress={onRetry} size="large" />
      </SafeAreaView>
    </View>
  );
};
const styles = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: COLORS.pauseOverlay },
  content: { flex: 1, padding: 12, justifyContent: 'space-between' },
  menu: {
    width: 44,
    minHeight: 44,
    padding: 0,
    alignSelf: 'flex-start',
    backgroundColor: COLORS.backgroundDeep,
  },
  score: { alignItems: 'center', gap: 12 },
  best: { color: COLORS.chromeGold, fontSize: 15, fontVariant: ['tabular-nums'] },
  newBest: { color: COLORS.chromeGold, fontSize: 15, fontWeight: '700' },
  shards: { color: COLORS.textMuted, fontSize: 15 },
});
