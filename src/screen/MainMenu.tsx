import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type React from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { audioManager } from '../audio/audioManager';
import { themed } from '../const/colors';
import { useHighscoreStore } from '../state/highscoreStore';
import { ChromeText, GlassButton, ShardBalance, SynthwaveBackground } from '../ui';

type RootStackParamList = {
  MainMenu: undefined;
  Play: undefined;
  Settings: undefined;
  HighScores: undefined;
  Instructions: { fromFirstPlay?: boolean };
  Shop: undefined;
};

interface MainMenuProps {
  navigation: NativeStackNavigationProp<RootStackParamList, 'MainMenu'>;
}

export const MainMenuScreen: React.FC<MainMenuProps> = ({ navigation }) => {
  const styles = useStyles();

  const { t } = useTranslation();
  const { width, height, fontScale } = useWindowDimensions();
  const wide = width >= 700 && width > height;
  const pair = { ...styles.pair, flexBasis: 160 * fontScale + 40 };
  const bestScore = useHighscoreStore((state) => state.getBestScore());

  function openScreen(screen: Exclude<keyof RootStackParamList, 'MainMenu' | 'Instructions'>) {
    void audioManager.playMusic();
    navigation.navigate(screen);
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={[styles.menu, { maxWidth: wide ? 1040 : 560 }, wide && styles.wide]}>
          <View style={styles.header}>
            <ChromeText size={64}>{t('appTitle')}</ChromeText>
            <ShardBalance />
          </View>
          <View style={styles.art}>
            <SynthwaveBackground showHazards={width <= height && fontScale <= 1.5} />
          </View>
          <View style={[styles.bottom, wide && styles.wideBottom]}>
            <Text maxFontSizeMultiplier={2} style={styles.best}>
              Best {bestScore}
            </Text>
            <View style={styles.secondaryRow}>
              <View style={pair}>
                <GlassButton
                  testID="menu.shop"
                  title={t('mainMenu.shop')}
                  onPress={() => openScreen('Shop')}
                  variant="secondary"
                  style={styles.secondaryButton}
                />
                <GlassButton
                  testID="menu.scores"
                  title={t('mainMenu.highScores')}
                  onPress={() => openScreen('HighScores')}
                  variant="secondary"
                  style={styles.secondaryButton}
                />
              </View>
              <View style={pair}>
                <GlassButton
                  testID="menu.instructions"
                  title={t('mainMenu.howToPlay')}
                  onPress={() => {
                    void audioManager.playMusic();
                    navigation.navigate('Instructions', { fromFirstPlay: false });
                  }}
                  variant="secondary"
                  style={styles.secondaryButton}
                />
                <GlassButton
                  testID="menu.settings"
                  title={t('mainMenu.settings')}
                  onPress={() => openScreen('Settings')}
                  variant="secondary"
                  style={styles.secondaryButton}
                />
              </View>
            </View>
            <GlassButton
              testID="menu.play"
              title={t('common.play')}
              onPress={() => openScreen('Play')}
              variant="primary"
              size="large"
            />
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const useStyles = themed((colors) => ({
  container: { flex: 1, backgroundColor: colors.backgroundDeep },
  menu: {
    flex: 1,
    justifyContent: 'space-between',
    gap: 32,
    width: '100%',
    maxWidth: 1040,
    alignSelf: 'center',
  },
  wide: { flexDirection: 'row', alignItems: 'center', gap: 48 },
  content: { flexGrow: 1, justifyContent: 'space-between', padding: 12, paddingTop: 24 },
  header: {
    flexShrink: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  art: { flex: 1, alignSelf: 'stretch', overflow: 'hidden' },
  bottom: { gap: 16, flexShrink: 1, width: '100%', maxWidth: 560 },
  wideBottom: { width: '50%' },
  best: { color: colors.accent, fontSize: 15, fontVariant: ['tabular-nums'], marginBottom: 20 },
  secondaryRow: {
    flexWrap: 'wrap',
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 16,
  },
  pair: { flexDirection: 'row', flexGrow: 1, flexShrink: 1, gap: 16 },
  secondaryButton: { paddingHorizontal: 8, flex: 1 },
}));
