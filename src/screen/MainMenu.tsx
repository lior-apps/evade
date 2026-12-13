import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type React from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { audioManager } from '../audio/audioManager';
import { themed } from '../const/colors';
import { useHighscoreStore } from '../state/highscoreStore';
import { ChromeText, GlassButton, ShardBalance, SynthwaveBackground } from '../ui';
import { reveal } from '../ui/motion';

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

function scale(height: number, min: number, max: number, ratio: number) {
  return Math.max(min, Math.min(max, Math.round(height * ratio)));
}

export const MainMenuScreen: React.FC<MainMenuProps> = ({ navigation }) => {
  const styles = useStyles();
  const { t } = useTranslation();
  const { width, height, fontScale } = useWindowDimensions();
  const wide = width >= 700 && width > height;
  // Large Dynamic Type can make secondary labels/buttons taller than a short phone.
  const needsScroll = fontScale > 1.5;
  const gap = scale(height, 8, 32, 0.035);
  const contentStyle = [
    styles.content,
    { padding: scale(height, 8, 12, 0.015), paddingTop: scale(height, 12, 24, 0.03) },
  ];
  const bestScore = useHighscoreStore((state) => state.getBestScore());

  function open(screen: Exclude<keyof RootStackParamList, 'MainMenu' | 'Instructions'>) {
    void audioManager.playMusic();
    navigation.navigate(screen);
  }

  const menu = (
    <View style={[styles.menu, { maxWidth: wide ? 1040 : 560, gap }, wide && styles.wide]}>
      <View style={styles.header}>
        <ChromeText size={64}>{t('appTitle')}</ChromeText>
        <ShardBalance />
      </View>
      <View style={styles.art}>
        <SynthwaveBackground showHazards={width <= height && fontScale <= 1.5} />
      </View>
      <MenuActions
        bestScore={bestScore}
        bestGap={scale(height, 8, 20, 0.02)}
        bottomGap={scale(height, 10, 16, 0.02)}
        fontScale={fontScale}
        wide={wide}
        onShop={() => open('Shop')}
        onScores={() => open('HighScores')}
        onInstructions={() => {
          void audioManager.playMusic();
          navigation.navigate('Instructions', { fromFirstPlay: false });
        }}
        onSettings={() => open('Settings')}
        onPlay={() => open('Play')}
      />
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      {needsScroll ? (
        <ScrollView contentContainerStyle={contentStyle} keyboardShouldPersistTaps="handled">
          {menu}
        </ScrollView>
      ) : (
        <View style={[contentStyle, styles.fill]}>{menu}</View>
      )}
    </SafeAreaView>
  );
};

function MenuActions({
  bestScore,
  bestGap,
  bottomGap,
  fontScale,
  wide,
  onShop,
  onScores,
  onInstructions,
  onSettings,
  onPlay,
}: {
  bestScore: number;
  bestGap: number;
  bottomGap: number;
  fontScale: number;
  wide: boolean;
  onShop: () => void;
  onScores: () => void;
  onInstructions: () => void;
  onSettings: () => void;
  onPlay: () => void;
}) {
  const styles = useStyles();
  const { t } = useTranslation();
  const pair = { ...styles.pair, flexBasis: 160 * fontScale + 40 };
  return (
    <View style={[styles.bottom, { gap: bottomGap }, wide && styles.wideBottom]}>
      <Animated.Text
        key={bestScore}
        entering={reveal}
        maxFontSizeMultiplier={2}
        style={[styles.best, { marginBottom: bestGap }]}
      >
        {t('mainMenu.best', { score: bestScore })}
      </Animated.Text>
      <View style={styles.secondaryRow}>
        <View style={pair}>
          <GlassButton
            testID="menu.shop"
            title={t('mainMenu.shop')}
            onPress={onShop}
            variant="secondary"
            style={styles.secondaryButton}
          />
          <GlassButton
            testID="menu.scores"
            title={t('mainMenu.highScores')}
            onPress={onScores}
            variant="secondary"
            style={styles.secondaryButton}
          />
        </View>
        <View style={pair}>
          <GlassButton
            testID="menu.instructions"
            title={t('mainMenu.howToPlay')}
            onPress={onInstructions}
            variant="secondary"
            style={styles.secondaryButton}
          />
          <GlassButton
            testID="menu.settings"
            title={t('mainMenu.settings')}
            onPress={onSettings}
            variant="secondary"
            style={styles.secondaryButton}
          />
        </View>
      </View>
      <GlassButton
        testID="menu.play"
        title={t('common.play')}
        onPress={onPlay}
        variant="primary"
        size="large"
      />
    </View>
  );
}

const useStyles = themed((colors) => ({
  container: { flex: 1, backgroundColor: colors.backgroundDeep },
  fill: { flex: 1 },
  menu: {
    flex: 1,
    justifyContent: 'space-between',
    width: '100%',
    maxWidth: 1040,
    alignSelf: 'center',
    minHeight: 0,
  },
  wide: { flexDirection: 'row', alignItems: 'center', gap: 48 },
  content: { flexGrow: 1, justifyContent: 'space-between' },
  header: {
    flexShrink: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  art: { flex: 1, alignSelf: 'stretch', overflow: 'hidden', minHeight: 0 },
  bottom: { flexShrink: 0, width: '100%', maxWidth: 560 },
  wideBottom: { width: '50%' },
  best: { color: colors.accent, fontSize: 15, fontVariant: ['tabular-nums'] },
  secondaryRow: {
    flexWrap: 'wrap',
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  pair: { flexDirection: 'row', flexGrow: 1, flexShrink: 1, gap: 12 },
  secondaryButton: { paddingHorizontal: 8, flex: 1 },
}));
