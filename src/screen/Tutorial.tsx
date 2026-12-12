import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type React from 'react';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  cancelAnimation,
  Easing,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  trackTutorialCompleted,
  trackTutorialSkipped,
  trackTutorialStarted,
  trackTutorialStepViewed,
} from '../analytics';
import { COLORS } from '../const/colors';
import { Booster } from '../entity/Booster';
import { Debuff } from '../entity/Debuff';
import { Enemy } from '../entity/Enemy';
import { Player } from '../entity/Player';
import { useCosmeticStore } from '../state/cosmeticStore';
import { useSettingsStore } from '../state/settingsStore';
import { ChromeText, GlassButton, SynthwaveBackground } from '../ui';
import { HelpButton } from '../ui/HelpButton';
import { getNextTutorialStep } from './onboardingDebug';

type RootStackParamList = {
  MainMenu: undefined;
  Tutorial: { replay?: boolean } | undefined;
};

interface TutorialProps {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Tutorial'>;
  route: { params?: { replay?: boolean } };
}

type TutorialStepId = 'move' | 'dodge' | 'items' | 'diamonds';

const STEPS: readonly TutorialStepId[] = ['move', 'dodge', 'items', 'diamonds'];
const STAGE_WIDTH = 280;
const STAGE_HEIGHT = 180;

function useTutorialScreen({ navigation, route }: TutorialProps) {
  const { t } = useTranslation();
  const [stepIndex, setStepIndex] = useState(0);
  const setHasSeenTutorial = useSettingsStore((state) => state.setHasSeenTutorial);
  const equipped = useCosmeticStore((state) => state.equipped);
  const reducedMotion = useReducedMotion();
  const replay = route.params?.replay ?? false;
  const playerX = useSharedValue(STAGE_WIDTH / 2);
  const playerY = useSharedValue(STAGE_HEIGHT / 2);
  useTutorialMotion(stepIndex, reducedMotion, playerX);
  useEffect(() => trackTutorialStarted(), []);
  useEffect(() => {
    trackTutorialStepViewed({ step: stepIndex, step_name: STEPS[stepIndex] ?? 'move' });
  }, [stepIndex]);
  const finish = useCallback(() => {
    setHasSeenTutorial(true);
    if (replay) {
      navigation.goBack();
    } else {
      navigation.replace('MainMenu');
    }
  }, [setHasSeenTutorial, replay, navigation]);
  const handleNext = useCallback(() => {
    const { nextStep, done } = getNextTutorialStep(stepIndex, STEPS.length);
    if (done) {
      trackTutorialCompleted();
      finish();
    } else {
      setStepIndex(nextStep);
    }
  }, [stepIndex, finish]);
  const step = STEPS[stepIndex];
  const isLastStep = stepIndex === STEPS.length - 1;
  const renderVisual = createTutorialVisual(step, playerX, playerY, equipped, t);
  return { t, stepIndex, step, finish, renderVisual, isLastStep, handleNext };
}

export const TutorialScreen: React.FC<TutorialProps> = (props) => {
  const context = useTutorialScreen(props);
  const { t, stepIndex, step, finish, renderVisual, isLastStep, handleNext } = context;

  return (
    <View style={styles.container}>
      <SynthwaveBackground />
      <TutorialSafeArea
        t={t}
        stepIndex={stepIndex}
        step={step}
        finish={finish}
        renderVisual={renderVisual}
        isLastStep={isLastStep}
        handleNext={handleNext}
      />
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
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 16,
    gap: 16,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stepCounter: {
    color: COLORS.textMuted,
    fontSize: 14,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    letterSpacing: 1,
  },
  skipButton: {
    minWidth: 64,
    paddingHorizontal: 12,
  },
  progressRow: {
    flexDirection: 'row',
    gap: 8,
  },
  progressSegment: {
    flex: 1,
    height: 4,
    backgroundColor: COLORS.gridLines,
    borderRadius: 0,
  },
  progressSegmentActive: {
    backgroundColor: COLORS.chromeGold,
  },
  body: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 24,
  },
  stage: {
    width: STAGE_WIDTH,
    height: STAGE_HEIGHT,
    backgroundColor: COLORS.backgroundPanel,
    borderWidth: 1,
    borderColor: COLORS.gridLines,
    borderRadius: 0,
    overflow: 'hidden',
    position: 'relative',
  },
  dragTrack: {
    position: 'absolute',
    left: 64,
    right: 64,
    top: STAGE_HEIGHT / 2 - 1,
    height: 2,
    backgroundColor: COLORS.gridLines,
  },
  itemsSplit: {
    flex: 1,
    flexDirection: 'row',
  },
  itemsColumn: {
    flex: 3,
    paddingTop: 16,
    alignItems: 'center',
  },
  itemsColumnNarrow: {
    flex: 1.2,
    paddingTop: 16,
    alignItems: 'center',
  },
  itemsDivider: {
    width: 1,
    backgroundColor: COLORS.gridLines,
  },
  collectLabel: {
    color: '#44ff44',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.5,
  },
  avoidLabel: {
    color: COLORS.neonMagenta,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.5,
  },
  entityRow: {
    width: 200,
    height: 100,
    position: 'relative',
  },
  entitySingle: {
    width: 72,
    height: 100,
    position: 'relative',
  },
  diamondsStage: {
    height: 'auto',
    minHeight: STAGE_HEIGHT,
    paddingVertical: 16,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
    borderColor: COLORS.chromeGold,
  },
  diamondGlyph: {
    width: 36,
    height: 36,
    backgroundColor: COLORS.chromeGold,
    transform: [{ rotate: '45deg' }],
  },
  diamondBadge: {
    borderWidth: 1,
    borderColor: COLORS.chromeGold,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  diamondBadgeText: {
    color: COLORS.chromeGold,
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
  },
  title: {
    textAlign: 'center',
  },
  description: {
    color: COLORS.textPrimary,
    fontSize: 16,
    lineHeight: 24,
    textAlign: 'center',
    maxWidth: 320,
  },
});

function createTutorialVisual(
  step: string | undefined,
  playerX: ReturnType<typeof useSharedValue<number>>,
  playerY: ReturnType<typeof useSharedValue<number>>,
  equipped: ReturnType<typeof useCosmeticStore.getState>['equipped'],
  t: ReturnType<typeof useTranslation>['t'],
) {
  return () => {
    switch (step) {
      case 'move':
        return (
          <View style={styles.stage} accessible={false}>
            <View style={styles.dragTrack} />
            <Player
              x={playerX}
              y={playerY}
              shape={equipped.playerShape}
              colorId={equipped.playerColor}
              glow={equipped.playerGlow}
              trail={equipped.playerTrail}
            />
          </View>
        );
      case 'dodge':
        return (
          <View style={styles.stage} accessible={false}>
            <Enemy x={62} y={54} speedTier="slow" ttlPercent={1} theme={equipped.enemyTheme} />
            <Enemy
              x={144}
              y={118}
              speedTier="medium"
              ttlPercent={0.55}
              theme={equipped.enemyTheme}
            />
            <Enemy x={222} y={64} speedTier="fast" ttlPercent={0.15} theme={equipped.enemyTheme} />
          </View>
        );
      case 'items':
        return (
          <View style={styles.stage} accessible={false}>
            <View style={styles.itemsSplit}>
              <View style={styles.itemsColumn}>
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  maxFontSizeMultiplier={1.6}
                  style={styles.collectLabel}
                >
                  {t('tutorial.steps.collectLabel')}
                </Text>
                <View style={styles.entityRow}>
                  <Booster x={34} y={48} type="plus" ttlPercent={1} />
                  <Booster x={100} y={48} type="shield" ttlPercent={1} />
                  <Booster x={166} y={48} type="multiplier" ttlPercent={1} />
                </View>
              </View>
              <View style={styles.itemsDivider} />
              <View style={styles.itemsColumnNarrow}>
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  maxFontSizeMultiplier={1.6}
                  style={styles.avoidLabel}
                >
                  {t('tutorial.steps.avoidLabel')}
                </Text>
                <View style={styles.entitySingle}>
                  <Debuff x={36} y={48} type="enlarge" ttlPercent={1} />
                </View>
              </View>
            </View>
          </View>
        );
      case 'diamonds':
        return (
          <View style={[styles.stage, styles.diamondsStage]} accessible={false}>
            <View style={styles.diamondGlyph} />
            <View style={styles.diamondBadge}>
              <Text style={styles.diamondBadgeText}>{t('tutorial.steps.diamondsExample')}</Text>
            </View>
          </View>
        );
    }
  };
}

function useTutorialMotion(
  stepIndex: number,
  reducedMotion: boolean,
  playerX: ReturnType<typeof useSharedValue<number>>,
) {
  useEffect(() => {
    if (stepIndex === 0 && !reducedMotion) {
      playerX.value = STAGE_WIDTH / 2 - 56;
      playerX.value = withRepeat(
        withSequence(
          withTiming(STAGE_WIDTH / 2 + 56, { duration: 1100, easing: Easing.inOut(Easing.ease) }),
          withTiming(STAGE_WIDTH / 2 - 56, { duration: 1100, easing: Easing.inOut(Easing.ease) }),
        ),
        -1,
        false,
      );
    } else {
      cancelAnimation(playerX);
      playerX.value = STAGE_WIDTH / 2;
    }
    return () => cancelAnimation(playerX);
  }, [stepIndex, reducedMotion, playerX]);
}

function TutorialSafeArea({
  t,
  stepIndex,
  step,
  finish,
  renderVisual,
  isLastStep,
  handleNext,
}: Pick<
  ReturnType<typeof useTutorialScreen>,
  't' | 'stepIndex' | 'step' | 'finish' | 'renderVisual' | 'isLastStep' | 'handleNext'
>) {
  return (
    <TutorialSafeAreaSection
      t={t}
      stepIndex={stepIndex}
      step={step}
      finish={finish}
      renderVisual={renderVisual}
      isLastStep={isLastStep}
      handleNext={handleNext}
    />
  );
}

function TutorialSafeAreaSection({
  t,
  stepIndex,
  step,
  finish,
  renderVisual,
  isLastStep,
  handleNext,
}: Pick<
  ReturnType<typeof useTutorialScreen>,
  't' | 'stepIndex' | 'step' | 'finish' | 'renderVisual' | 'isLastStep' | 'handleNext'
>) {
  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.content}>
        <View style={styles.topBar}>
          <Text style={styles.stepCounter}>
            {t('tutorial.stepCounter', { current: stepIndex + 1, total: STEPS.length })}
          </Text>
          <GlassButton
            testID="tutorial.skip"
            title={t('tutorial.skip')}
            onPress={() => {
              trackTutorialSkipped({ step: stepIndex });
              finish();
            }}
            variant="secondary"
            style={styles.skipButton}
          />
        </View>

        <View style={styles.progressRow} accessible={false}>
          {STEPS.map((id, index) => (
            <View
              key={id}
              style={[styles.progressSegment, index <= stepIndex && styles.progressSegmentActive]}
            />
          ))}
        </View>

        <ScrollView contentContainerStyle={styles.body}>
          {renderVisual()}
          <ChromeText size={44} style={styles.title}>
            {t(`tutorial.steps.${step}Title`)}
          </ChromeText>
          <HelpButton
            topic={t(`tutorial.steps.${step}Title`)}
            text={t(`tutorial.steps.${step}Body`)}
            testID={`tutorial.help.${step}`}
          />
        </ScrollView>

        <GlassButton
          testID="tutorial.next"
          title={isLastStep ? t('tutorial.done') : t('tutorial.next')}
          onPress={handleNext}
          variant="primary"
          size="large"
        />
      </View>
    </SafeAreaView>
  );
}
