import type React from 'react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedProps,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { adManager } from '../ads/adManager';
import { themed, useColors } from '../const/colors';
import { ChromeText, GlassButton, HexFrame } from '../ui';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface ContinueModalProps {
  visible: boolean;
  canContinue: boolean;
  onContinue: () => void;
  onDecline: () => void;
}

const COUNTDOWN_DURATION = 5;
const RING_SIZE = 120;
const RING_STROKE_WIDTH = 6;
const RING_RADIUS = (RING_SIZE - RING_STROKE_WIDTH) / 2;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

function useContinueModal({ visible, onContinue, onDecline }: ContinueModalProps) {
  const { t } = useTranslation();
  const [countdown, setCountdown] = useState(COUNTDOWN_DURATION);
  const [isLoading, setIsLoading] = useState(false);
  const [countdownExpired, setCountdownExpired] = useState(false);
  const isProcessingRef = useRef(false);
  const ringProgress = useSharedValue(1);
  useEffect(() => {
    if (countdownExpired && !isProcessingRef.current) {
      onDecline();
    }
  }, [countdownExpired, onDecline]);
  useEffect(() => {
    if (!visible) {
      setCountdown(COUNTDOWN_DURATION);
      setCountdownExpired(false);
      isProcessingRef.current = false;
      cancelAnimation(ringProgress);
      ringProgress.value = 1;
      return;
    }

    ringProgress.value = withTiming(0, {
      duration: COUNTDOWN_DURATION * 1000,
      easing: Easing.linear,
    });

    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setCountdownExpired(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      clearInterval(timer);
      cancelAnimation(ringProgress);
    };
  }, [visible, ringProgress]);
  const animatedCircleProps = useAnimatedProps(() => ({
    strokeDashoffset: RING_CIRCUMFERENCE * (1 - ringProgress.value),
  }));
  const handleWatchAd = async () => {
    isProcessingRef.current = true;
    setIsLoading(true);
    const success = await adManager.showRewarded(() => {
      onContinue();
    }, 'continue');
    setIsLoading(false);

    if (!success) {
      isProcessingRef.current = false;
      onDecline();
    }
  };
  return { t, animatedCircleProps, countdown, isLoading, handleWatchAd, onDecline };
}

export const ContinueModal: React.FC<ContinueModalProps> = (props) => {
  const styles = useStyles();
  const colors = useColors();

  const context = useContinueModal(props);
  const { t, animatedCircleProps, countdown, isLoading, handleWatchAd, onDecline } = context;
  if (!props.visible || !props.canContinue) return null;
  return (
    <View style={styles.overlay}>
      <HexFrame width={340} height={380} color="cyan" glowPulse style={styles.frame}>
        <ScrollView style={{ width: '100%' }} contentContainerStyle={styles.content}>
          <ChromeText size={32}>{t('continue.title', 'Continue?')}</ChromeText>

          <ContinueModalCountdownContainer
            animatedCircleProps={animatedCircleProps}
            countdown={countdown}
          />

          <View style={styles.buttonsContainer}>
            {isLoading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator color={colors.textPrimary} size="large" />
              </View>
            ) : (
              <GlassButton
                title={t('continue.watchAd', 'Watch Ad to Continue')}
                onPress={handleWatchAd}
                variant="primary"
                disabled={!adManager.isRewardedReady()}
                style={styles.button}
              />
            )}
            <GlassButton
              title={t('continue.decline', 'No Thanks')}
              onPress={onDecline}
              variant="secondary"
              style={styles.button}
            />
          </View>
        </ScrollView>
      </HexFrame>
    </View>
  );
};

const useStyles = themed((colors) => ({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.pauseOverlay,
    justifyContent: 'center',
    alignItems: 'center',
  },
  frame: {
    maxHeight: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 16,
    overflow: 'visible',
  },
  countdownContainer: {
    width: RING_SIZE,
    height: RING_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 16,
    overflow: 'visible',
  },
  ringSvg: {
    position: 'absolute',
  },
  countdownTextContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },
  buttonsContainer: {
    width: '100%',
    alignItems: 'center',
    gap: 16,
  },
  loadingContainer: {
    height: 52,
    justifyContent: 'center',
    alignItems: 'center',
  },
  button: {
    width: '100%',
    maxWidth: 300,
    paddingHorizontal: 12,
  },
}));

function ContinueModalCountdownContainer({
  animatedCircleProps,
  countdown,
}: Pick<ReturnType<typeof useContinueModal>, 'animatedCircleProps' | 'countdown'>) {
  const styles = useStyles();
  const colors = useColors();

  return (
    <View style={styles.countdownContainer}>
      <Svg width={RING_SIZE} height={RING_SIZE} style={styles.ringSvg}>
        <Circle
          cx={RING_SIZE / 2}
          cy={RING_SIZE / 2}
          r={RING_RADIUS}
          stroke={colors.backgroundPanel}
          strokeWidth={RING_STROKE_WIDTH}
          fill="none"
        />
        <AnimatedCircle
          cx={RING_SIZE / 2}
          cy={RING_SIZE / 2}
          r={RING_RADIUS}
          stroke={colors.textPrimary}
          strokeWidth={RING_STROKE_WIDTH}
          fill="none"
          strokeDasharray={RING_CIRCUMFERENCE}
          animatedProps={animatedCircleProps}
          strokeLinecap="round"
          rotation="-90"
          origin={`${RING_SIZE / 2}, ${RING_SIZE / 2}`}
        />
      </Svg>
      <View style={styles.countdownTextContainer}>
        <ChromeText size={48}>{String(countdown)}</ChromeText>
      </View>
    </View>
  );
}
