import type React from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { themed } from '../const/colors';
import type { EnemyTheme } from '../cosmetics/constants';
import { Enemy } from '../entity/Enemy';
import { ChromeText, GlassButton } from '../ui';
import { reveal } from '../ui/motion';
import { ShareIcon } from '../ui/ShareIcon';
import { GAME } from './constants';
import type { GameOverData } from './GameEngine';
import { shareScore } from './shareScore';

export type FatalHazard = GameOverData & { theme: EnemyTheme; seconds: number };

interface GameOverModalProps {
  visible: boolean;
  busy?: boolean;
  score: number;
  bestScore: number;
  isNewBest: boolean;
  shardsEarned: number;
  fatalHazard: FatalHazard | null;
  onRetry: () => void;
  onMenu: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  visible,
  busy = false,
  score,
  bestScore,
  isNewBest,
  shardsEarned,
  fatalHazard,
  onRetry,
  onMenu,
}) => {
  const styles = useStyles();

  const { t } = useTranslation();
  if (!visible) return null;
  return (
    <View testID="results.screen" style={styles.overlay}>
      <SafeAreaView style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.header}>
            <GlassButton
              testID="results.menu"
              title="×"
              size="large"
              accessibilityLabel={t('common.menu')}
              onPress={onMenu}
              disabled={busy}
              variant="secondary"
              style={styles.menu}
            />
            {fatalHazard?.enemy && (
              <View style={styles.hazard}>
                <Enemy
                  x={GAME.ENEMY_RADIUS}
                  y={GAME.ENEMY_RADIUS}
                  {...fatalHazard.enemy}
                  theme={fatalHazard.theme}
                />
              </View>
            )}
          </View>
          <Animated.View entering={reveal} style={styles.score}>
            <ChromeText testID="results.score" size={120}>
              {String(score)}
            </ChromeText>
            <Text testID="results.best" style={styles.best}>
              {t('play.best', { score: Math.max(bestScore, score) })}
            </Text>
            {isNewBest && <Text style={styles.newBest}>{t('play.newBest')}</Text>}
            {shardsEarned > 0 && (
              <Text style={styles.shards}>{t('play.diamondsEarned', { count: shardsEarned })}</Text>
            )}
          </Animated.View>
          <View style={{ gap: 16 }}>
            <GlassButton
              testID="results.share"
              title={t('play.shareScore')}
              icon={<ShareIcon />}
              disabled={busy || !fatalHazard}
              variant="secondary"
              onPress={() => {
                if (!fatalHazard) return;
                void shareScore(fatalHazard.score, fatalHazard.seconds).catch(() =>
                  Alert.alert(t('play.shareFailed')),
                );
              }}
            />
            <GlassButton title={t('common.retry')} onPress={onRetry} disabled={busy} size="large" />
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
};
const useStyles = themed((colors) => ({
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: colors.pauseOverlay },
  content: {
    flexGrow: 1,
    padding: 12,
    gap: 16,
    justifyContent: 'space-between',
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
  },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  hazard: { width: GAME.ENEMY_RADIUS * 2, height: GAME.ENEMY_RADIUS * 2 },
  menu: {
    width: 44,
    minHeight: 44,
    paddingHorizontal: 0,
    paddingVertical: 0,
    alignSelf: 'flex-start',
    backgroundColor: colors.backgroundDeep,
  },
  score: { alignItems: 'center', gap: 12 },
  best: { color: colors.accent, fontSize: 15, fontVariant: ['tabular-nums'] },
  newBest: { color: colors.accent, fontSize: 15, fontWeight: '700' },
  shards: { color: colors.textMuted, fontSize: 15 },
}));
