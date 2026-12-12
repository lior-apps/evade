import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type React from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS } from '../const/colors';
import { ENEMY_THEMES } from '../cosmetics/constants';
import { getTTLColor } from '../entity/Enemy';
import { useCosmeticStore } from '../state/cosmeticStore';
import { ChromeText, GlassButton, SynthwaveBackground } from '../ui';
import { HelpButton } from '../ui/HelpButton';

type RootStackParamList = {
  MainMenu: undefined;
  Play: undefined;
  Settings: undefined;
  HighScores: undefined;
  Instructions: { fromFirstPlay?: boolean };
};

interface InstructionsProps {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Instructions'>;
  route: { params?: { fromFirstPlay?: boolean } };
}

export const InstructionsScreen: React.FC<InstructionsProps> = ({ navigation, route }) => {
  const { t } = useTranslation();
  const fromFirstPlay = route.params?.fromFirstPlay ?? false;

  const handleContinue = () => {
    if (fromFirstPlay) {
      navigation.replace('Play');
    } else {
      navigation.goBack();
    }
  };

  return (
    <View style={styles.container}>
      <SynthwaveBackground showStars showSun={false} showHalos={false} />
      <SafeAreaView style={styles.safeArea}>
        {!fromFirstPlay && (
          <View style={styles.header}>
            <GlassButton
              title="←"
              accessibilityLabel={t('common.back')}
              onPress={() => navigation.goBack()}
              variant="secondary"
              style={styles.backButton}
            />
          </View>
        )}
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.titleContainer}>
            <ChromeText size={32}>{t('instructions.title')}</ChromeText>
          </View>

          {/* Goal */}
          <View style={styles.section}>
            <View style={styles.heading}>
              <Text style={styles.sectionTitle}>{t('instructions.goal')}</Text>
              <HelpButton
                topic={t('instructions.goal')}
                text={t('instructions.goalText')}
                testID="instructions.help.goalText"
              />
            </View>
          </View>

          {/* Controls */}
          <View style={styles.section}>
            <View style={styles.heading}>
              <Text style={styles.sectionTitle}>{t('instructions.controlsTitle')}</Text>
              <HelpButton
                topic={t('instructions.controlsTitle')}
                text={t('instructions.controlsText')}
                testID="instructions.help.controlsText"
              />
            </View>
          </View>

          <EnemyLegend />
          <InstructionItems t={t} />

          {/* Tips */}
          <View style={styles.section}>
            <View style={styles.heading}>
              <Text style={styles.sectionTitle}>{t('instructions.tips')}</Text>
              <HelpButton
                topic={t('instructions.tips')}
                text={[1, 2, 3, 4].map((n) => t(`instructions.tip${n}`)).join('\n\n')}
                testID="instructions.help.tips"
              />
            </View>
          </View>

          <GlassButton
            title={fromFirstPlay ? t('instructions.startPlaying') : t('instructions.gotIt')}
            onPress={handleContinue}
            variant="primary"
            style={styles.actionButton}
          />
        </ScrollView>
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
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  backButton: {
    minWidth: 44,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  scrollContent: {
    padding: 24,
    paddingBottom: 40,
  },
  titleContainer: {
    alignItems: 'center',
    marginBottom: 24,
    overflow: 'visible',
  },
  section: {
    marginBottom: 24,
    gap: 16,
    backgroundColor: '#151516',
    borderRadius: 0,
    padding: 16,
    borderWidth: 1,
    borderColor: '#343431',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.neonCyan,
    flex: 1,
    letterSpacing: 2,
  },
  text: {
    fontSize: 16,
    color: COLORS.text,
    lineHeight: 24,
  },
  hint: {
    marginTop: 12,
    fontStyle: 'italic',
    opacity: 0.8,
  },
  heading: { flexDirection: 'row', alignItems: 'center', gap: 12, justifyContent: 'space-between' },
  // Enemy shapes
  enemyShape: {
    width: 28,
    height: 28,
  },
  circle: {
    borderRadius: 14,
    backgroundColor: COLORS.neonMagenta,
  },
  diamond: {
    backgroundColor: COLORS.neonMagenta,
    borderRadius: 0,
    transform: [{ rotate: '45deg' }, { scale: 0.8 }],
  },
  triangleIcon: {
    width: 0,
    height: 0,
    borderLeftWidth: 14,
    borderRightWidth: 14,
    borderBottomWidth: 24,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderBottomColor: COLORS.neonMagenta,
  },
  legendIcon: { width: 32, alignItems: 'center' },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 },
  boosterIcon: {
    width: 32,
    height: 32,
    backgroundColor: '#44ff44',
    borderRadius: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  plusH: {
    position: 'absolute',
    width: 16,
    height: 4,
    backgroundColor: '#000',
    borderRadius: 2,
  },
  plusV: {
    position: 'absolute',
    width: 4,
    height: 16,
    backgroundColor: '#000',
    borderRadius: 2,
  },
  shieldOuter: {
    width: 14,
    height: 18,
    backgroundColor: '#000',
    borderTopLeftRadius: 7,
    borderTopRightRadius: 7,
    borderBottomLeftRadius: 3,
    borderBottomRightRadius: 3,
    justifyContent: 'center',
    alignItems: 'center',
  },
  shieldInner: {
    width: 8,
    height: 10,
    backgroundColor: '#44ff44',
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
    borderBottomLeftRadius: 2,
    borderBottomRightRadius: 2,
    marginTop: -1,
  },
  multiplierIcon: {
    fontSize: 14,
    fontWeight: '900',
    color: '#000',
  },
  itemText: {
    fontSize: 16,
    color: COLORS.text,
    flex: 1,
  },
  // Debuff icon
  debuffIcon: {
    width: 32,
    height: 32,
    backgroundColor: '#ff4444',
    borderRadius: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  expandIcon: {
    width: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  expandArrow: {
    position: 'absolute',
    width: 0,
    height: 0,
    borderLeftWidth: 4,
    borderRightWidth: 4,
    borderBottomWidth: 6,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderBottomColor: '#000',
  },
  expandArrowUp: {
    top: 0,
  },
  expandArrowDown: {
    bottom: 0,
    transform: [{ rotate: '180deg' }],
  },
  expandArrowLeft: {
    left: 0,
    transform: [{ rotate: '-90deg' }],
  },
  expandArrowRight: {
    right: 0,
    transform: [{ rotate: '90deg' }],
  },
  // Action Button
  actionButton: {
    marginTop: 16,
    alignSelf: 'center',
  },
});

function LegendRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={styles.itemRow}>
      <View style={styles.legendIcon}>{children}</View>
      <Text style={styles.itemText}>{label}</Text>
    </View>
  );
}

function InstructionItems({ t }: { t: ReturnType<typeof useTranslation>['t'] }) {
  return (
    <>
      {/* Boosters */}
      <View style={styles.section}>
        <View style={styles.heading}>
          <Text style={styles.sectionTitle}>{t('instructions.boosters')}</Text>
          <HelpButton
            topic={t('instructions.boosters')}
            text={t('instructions.boostersText')}
            testID="instructions.help.boostersText"
          />
        </View>
        <View style={styles.itemRow}>
          <View style={styles.boosterIcon}>
            <View style={styles.plusH} />
            <View style={styles.plusV} />
          </View>
          <Text style={styles.itemText}>{t('instructions.bonusPoints')}</Text>
        </View>
        <View style={styles.itemRow}>
          <View style={styles.boosterIcon}>
            <View style={styles.shieldOuter}>
              <View style={styles.shieldInner} />
            </View>
          </View>
          <Text style={styles.itemText}>{t('instructions.shieldLabel')}</Text>
          <HelpButton
            topic={t('instructions.shieldLabel')}
            text={t('instructions.shield')}
            testID="instructions.help.shield"
          />
        </View>
        <View style={styles.itemRow}>
          <View style={styles.boosterIcon}>
            <Text allowFontScaling={false} style={styles.multiplierIcon}>
              x3
            </Text>
          </View>
          <Text style={styles.itemText}>{t('instructions.multiplierLabel')}</Text>
          <HelpButton
            topic={t('instructions.multiplierLabel')}
            text={t('instructions.multiplier')}
            testID="instructions.help.multiplier"
          />
        </View>
      </View>

      {/* Debuffs */}
      <View style={styles.section}>
        <View style={styles.heading}>
          <Text style={styles.sectionTitle}>{t('instructions.debuffs')}</Text>
          <HelpButton
            topic={t('instructions.debuffs')}
            text={t('instructions.debuffsText')}
            testID="instructions.help.debuffsText"
          />
        </View>
        <View style={styles.itemRow}>
          <View style={styles.debuffIcon}>
            <View style={styles.expandIcon}>
              <View style={[styles.expandArrow, styles.expandArrowUp]} />
              <View style={[styles.expandArrow, styles.expandArrowDown]} />
              <View style={[styles.expandArrow, styles.expandArrowLeft]} />
              <View style={[styles.expandArrow, styles.expandArrowRight]} />
            </View>
          </View>
          <Text style={styles.itemText}>{t('instructions.enlargeLabel')}</Text>
          <HelpButton
            topic={t('instructions.enlargeLabel')}
            text={t('instructions.enlarge')}
            testID="instructions.help.enlarge"
          />
        </View>
      </View>
    </>
  );
}

function EnemyLegend() {
  const { t } = useTranslation();
  const enemyColor =
    ENEMY_THEMES[useCosmeticStore((state) => state.equipped.enemyTheme)].colors.palette[0] ??
    COLORS.neonMagenta;
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{t('instructions.enemies')}</Text>
      <Text style={styles.text}>{t('instructions.shapeShowsSpeed')}</Text>
      <LegendRow label={t('instructions.slow')}>
        <View style={[styles.enemyShape, styles.circle, { backgroundColor: enemyColor }]} />
      </LegendRow>
      <LegendRow label={t('instructions.medium')}>
        <View style={[styles.enemyShape, styles.diamond, { backgroundColor: enemyColor }]} />
      </LegendRow>
      <LegendRow label={t('instructions.fast')}>
        <View style={[styles.triangleIcon, { borderBottomColor: enemyColor }]} />
      </LegendRow>
      <View style={styles.heading}>
        <Text style={[styles.text, { flex: 1 }]}>Enemy duration</Text>
        <HelpButton
          topic="Enemy duration"
          text={t('instructions.colorShowsDuration')}
          testID="instructions.help.duration"
        />
      </View>
      {(
        [
          ['new', 1],
          ['half', 0.5],
          ['fading', 0],
        ] as const
      ).map(([key, age]) => (
        <LegendRow key={key} label={t(`instructions.${key}`)}>
          <View style={[styles.enemyShape, { backgroundColor: getTTLColor(age, enemyColor) }]} />
        </LegendRow>
      ))}
    </View>
  );
}
