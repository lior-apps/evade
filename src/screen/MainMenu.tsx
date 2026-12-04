import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type React from 'react';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { audioManager } from '../audio/audioManager';
import { COLORS } from '../const/colors';
import { useHighscoreStore } from '../state/highscoreStore';
import { useSettingsStore } from '../state/settingsStore';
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
  const { t } = useTranslation();
  const { hasSeenTutorial, setHasSeenTutorial } = useSettingsStore();
  const bestScore = useHighscoreStore((state) => state.getBestScore());

  const handlePlay = useCallback(() => {
    void audioManager.playMusic();
    if (!hasSeenTutorial) {
      setHasSeenTutorial(true);
      navigation.navigate('Instructions', { fromFirstPlay: true });
    } else {
      navigation.navigate('Play');
    }
  }, [hasSeenTutorial, setHasSeenTutorial, navigation]);

  return (
    <View style={styles.container}>
      <SynthwaveBackground showHazards />
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.content}>
          <View style={styles.header}>
            <ChromeText size={64}>{t('appTitle')}</ChromeText>
            <ShardBalance />
          </View>
          <View style={styles.bottom}>
            <Text style={styles.best}>BEST {bestScore}</Text>
            <View style={styles.secondaryRow}>
              <GlassButton
                title={t('mainMenu.shop').toUpperCase()}
                onPress={() => {
                  void audioManager.playMusic();
                  navigation.navigate('Shop');
                }}
                variant="secondary"
                style={styles.secondaryButton}
              />
              <GlassButton
                title={t('mainMenu.highScores').toUpperCase()}
                onPress={() => {
                  void audioManager.playMusic();
                  navigation.navigate('HighScores');
                }}
                variant="secondary"
                style={styles.secondaryButton}
              />
              <GlassButton
                title={t('mainMenu.howToPlay').toUpperCase()}
                onPress={() => {
                  void audioManager.playMusic();
                  navigation.navigate('Instructions', { fromFirstPlay: false });
                }}
                variant="secondary"
                style={styles.secondaryButton}
              />
              <GlassButton
                title={t('mainMenu.settings').toUpperCase()}
                onPress={() => {
                  void audioManager.playMusic();
                  navigation.navigate('Settings');
                }}
                variant="secondary"
                style={styles.secondaryButton}
              />
            </View>
            <GlassButton
              title={t('common.play')}
              onPress={handlePlay}
              variant="primary"
              size="large"
            />
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.backgroundDeep },
  safeArea: { flex: 1 },
  content: { flex: 1, justifyContent: 'space-between', padding: 12, paddingTop: 24 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  bottom: { gap: 16 },
  best: { color: COLORS.chromeGold, fontSize: 15, fontVariant: ['tabular-nums'], marginBottom: 20 },
  secondaryRow: { flexDirection: 'row', justifyContent: 'space-between' },
  secondaryButton: { paddingHorizontal: 8, flex: 1 },
});
