import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type React from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS } from '../const/colors';
import { gameServicesAvailable, showLeaderboard } from '../services/gameServices';
import { useHighscoreStore } from '../state/highscoreStore';
import { ChromeText, GlassButton, SynthwaveBackground } from '../ui';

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

const getRankStyle = (rank: number) => ({
  backgroundColor: 'transparent',
  borderColor: COLORS.gridLines,
  rankColor: rank === 1 ? COLORS.chromeGold : COLORS.textPrimary,
});

export const HighScoresScreen: React.FC<HighScoresProps> = ({ navigation }) => {
  const { t } = useTranslation();
  const { scores, clearScores } = useHighscoreStore();

  const handleClearScores = () => {
    Alert.alert(t('highScores.clearConfirmTitle'), t('highScores.clearConfirmMessage'), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('common.clear'), style: 'destructive', onPress: clearScores },
    ]);
  };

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
                        'highScores.onlineUnavailable',
                        'Online leaderboard is not configured yet.',
                      ),
                    );
                })
                .catch(() =>
                  Alert.alert(
                    t('common.error', 'Error'),
                    t('highScores.onlineUnavailable', 'Online leaderboard unavailable.'),
                  ),
                );
            }}
          />
        )}
        <View style={styles.content}>
          {scores.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyText}>{t('highScores.noScoresYet')}</Text>
              <Text style={styles.emptySubtext}>{t('highScores.playToSetScore')}</Text>
            </View>
          ) : (
            <>
              <View style={styles.tableHeader}>
                <Text style={[styles.headerText, styles.rankColumn]}>{t('highScores.rank')}</Text>
                <Text style={[styles.headerText, styles.scoreColumn]}>{t('highScores.score')}</Text>
                <Text style={[styles.headerText, styles.dateColumn]}>{t('highScores.date')}</Text>
              </View>
              <ScrollView style={styles.scoreList} showsVerticalScrollIndicator={false}>
                {scores.map((entry, index) => {
                  const rank = index + 1;
                  const rankStyle = getRankStyle(rank);

                  return (
                    <View
                      key={`${entry.date}-${index}`}
                      style={[
                        styles.scoreRow,
                        {
                          backgroundColor: rankStyle.backgroundColor,
                          borderBottomColor: rankStyle.borderColor,
                        },
                        rank === 1 && styles.firstPlaceRow,
                      ]}
                    >
                      <Text
                        style={[
                          styles.rankText,
                          styles.rankColumn,
                          { color: rankStyle.rankColor },
                          rank === 1 && styles.firstPlaceRank,
                        ]}
                      >
                        {rank}
                      </Text>
                      <Text
                        style={[
                          styles.scoreText,
                          styles.scoreColumn,
                          rank === 1 && styles.firstPlaceScore,
                        ]}
                      >
                        {entry.score}
                      </Text>
                      <Text style={[styles.dateText, styles.dateColumn]}>
                        {formatDate(entry.date)}
                      </Text>
                    </View>
                  );
                })}
              </ScrollView>
            </>
          )}
        </View>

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

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.backgroundDeep,
  },
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    overflow: 'visible',
  },
  backButton: {
    minWidth: 44,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  headerSpacer: {
    width: 100,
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
  emptyText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: COLORS.textMuted,
  },
  tableHeader: {
    flexDirection: 'row',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neonPurple,
    marginBottom: 8,
  },
  headerText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.neonPurple,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  scoreList: {
    flex: 1,
  },
  scoreRow: {
    flexDirection: 'row',
    paddingVertical: 14,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderRadius: 0,
    marginBottom: 4,
  },
  firstPlaceRow: {},
  rankColumn: {
    width: 60,
  },
  scoreColumn: {
    flex: 1,
  },
  dateColumn: {
    width: 140,
    textAlign: 'right',
  },
  rankText: {
    fontSize: 16,
    fontWeight: '600',
  },
  firstPlaceRank: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  scoreText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.chromeGold,
  },
  firstPlaceScore: {
    fontSize: 22,
  },
  dateText: {
    fontSize: 14,
    color: COLORS.textMuted,
  },
  footer: {
    paddingHorizontal: 24,
    paddingVertical: 16,
    alignItems: 'center',
  },
});
