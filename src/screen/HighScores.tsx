import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type React from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { themed } from '../const/colors';
import { gameServicesAvailable, showLeaderboard } from '../services/gameServices';
import { useHighscoreStore } from '../state/highscoreStore';
import { ChromeText, GlassButton, SynthwaveBackground } from '../ui';
import { reveal } from '../ui/motion';

type RootStackParamList = {
  MainMenu: undefined;
  Play: undefined;
  Settings: undefined;
  HighScores: undefined;
};

interface HighScoresProps {
  navigation: NativeStackNavigationProp<RootStackParamList, 'HighScores'>;
}

const formatDate = (isoString: string): string => {
  const date = new Date(isoString);
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

function useHighScoresScreen({ navigation }: HighScoresProps) {
  const { t } = useTranslation();
  const { scores, clearScores } = useHighscoreStore();
  const handleClearScores = () => {
    Alert.alert(t('highScores.clearConfirmTitle'), t('highScores.clearConfirmMessage'), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('common.clear'), style: 'destructive', onPress: clearScores },
    ]);
  };
  return { t, navigation, scores, handleClearScores };
}

export const HighScoresScreen: React.FC<HighScoresProps> = (props) => {
  const styles = useStyles();

  const context = useHighScoresScreen(props);
  const { t, navigation, scores, handleClearScores } = context;

  return (
    <View style={styles.container}>
      <SynthwaveBackground showStars showSun showHalos={false} sunPosition={0.35} />
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <GlassButton
            title="←"
            accessibilityLabel={t('common.back')}
            onPress={() => navigation.goBack()}
            variant="secondary"
            style={styles.backButton}
          />
          <ChromeText size={28}>{t('highScores.title')}</ChromeText>
          <View style={styles.headerSpacer} />
        </View>

        {gameServicesAvailable() && (
          <GlassButton
            title={t('highScores.onlineLeaderboard', 'Online leaderboard')}
            variant="secondary"
            onPress={() => {
              void showLeaderboard()
                .then((shown) => {
                  if (!shown)
                    Alert.alert(
                      t('highScores.onlineLeaderboard', 'Online leaderboard'),
                      t(
                        'highScores.gameSignInRequired',
                        Platform.OS === 'ios'
                          ? 'Sign in to Game Center.'
                          : 'Sign in to Play Games.',
                      ),
                    );
                })
                .catch(() =>
                  Alert.alert(
                    t('common.error', 'Error'),
                    t('highScores.onlineUnavailable', 'Could not open scores. Try again.'),
                  ),
                );
            }}
          />
        )}
        <HighScoresContent scores={scores} t={t} />

        {scores.length > 0 && (
          <View style={styles.footer}>
            <GlassButton
              title={t('highScores.clearAllScores')}
              onPress={handleClearScores}
              variant="danger"
            />
          </View>
        )}
      </SafeAreaView>
    </View>
  );
};

const layout = StyleSheet.create({
  safeArea: {
    flex: 1,
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
  },
  header: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 16,
    overflow: 'visible',
  },
  backButton: {
    minWidth: 44,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  headerSpacer: {
    width: 44,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 16,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scoreList: {
    flex: 1,
  },
  rankColumn: {
    minWidth: 44,
    flexShrink: 0,
  },
  scoreColumn: {
    minWidth: 70,
    flex: 1,
  },
  dateColumn: {
    maxWidth: '50%',
    flexShrink: 1,
    textAlign: 'right',
  },
  firstPlaceScore: {
    fontSize: 22,
  },
  footer: {
    paddingHorizontal: 24,
    paddingVertical: 16,
    alignItems: 'center',
  },
});
const useStyles = themed((colors) => ({
  ...layout,
  container: { flex: 1, backgroundColor: colors.backgroundDeep },
  emptyText: { fontSize: 20, fontWeight: 'bold', color: colors.textPrimary, marginBottom: 16 },
  emptySubtext: { fontSize: 14, color: colors.textMuted },
  tableHeader: {
    flexDirection: 'row',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.textPrimary,
    marginBottom: 16,
  },
  headerText: { fontSize: 12, fontWeight: '600', color: colors.textPrimary, letterSpacing: 1 },
  scoreRow: {
    borderBottomColor: colors.gridLines,
    flexDirection: 'row',
    paddingVertical: 14,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderRadius: 0,
    marginBottom: 4,
  },
  rankText: { color: colors.textPrimary, fontSize: 16, fontWeight: '600' },
  firstPlaceRank: { color: colors.accent, fontSize: 18, fontWeight: 'bold' },
  scoreText: { fontSize: 18, fontWeight: 'bold', color: colors.accent },
  dateText: { fontSize: 14, color: colors.textMuted },
}));

function HighScoresScoreList({ scores }: Pick<ReturnType<typeof useHighScoresScreen>, 'scores'>) {
  const styles = useStyles();

  return (
    <ScrollView style={styles.scoreList} showsVerticalScrollIndicator={false}>
      {scores.map((entry, index) => {
        const rank = index + 1;

        return (
          <View key={`${entry.date}-${entry.score}`} style={styles.scoreRow}>
            <Text
              maxFontSizeMultiplier={2}
              style={[styles.rankText, styles.rankColumn, rank === 1 && styles.firstPlaceRank]}
            >
              {rank}
            </Text>
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              maxFontSizeMultiplier={2}
              style={[styles.scoreText, styles.scoreColumn, rank === 1 && styles.firstPlaceScore]}
            >
              {entry.score}
            </Text>
            <Text maxFontSizeMultiplier={1.8} style={[styles.dateText, styles.dateColumn]}>
              {formatDate(entry.date)}
            </Text>
          </View>
        );
      })}
    </ScrollView>
  );
}

function HighScoresContent({
  scores,
  t,
}: Pick<ReturnType<typeof useHighScoresScreen>, 'scores' | 't'>) {
  const styles = useStyles();

  return (
    <Animated.View
      key={scores.length ? 'scores' : 'empty'}
      entering={reveal}
      style={styles.content}
    >
      {scores.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyText}>{t('highScores.noScoresYet')}</Text>
          <Text style={styles.emptySubtext}>{t('highScores.playToSetScore')}</Text>
        </View>
      ) : (
        <>
          <View style={styles.tableHeader}>
            <Text maxFontSizeMultiplier={1.65} style={[styles.headerText, styles.rankColumn]}>
              {t('highScores.rank')}
            </Text>
            <Text maxFontSizeMultiplier={1.65} style={[styles.headerText, styles.scoreColumn]}>
              {t('highScores.score')}
            </Text>
            <Text maxFontSizeMultiplier={1.65} style={[styles.headerText, styles.dateColumn]}>
              {t('highScores.date')}
            </Text>
          </View>
          <HighScoresScoreList scores={scores} />
        </>
      )}
    </Animated.View>
  );
}
