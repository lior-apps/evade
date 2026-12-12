import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import * as Haptics from 'expo-haptics';
import * as StoreReview from 'expo-store-review';
import type React from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { runOnJS, useSharedValue } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { adManager } from '../ads/adManager';
import { AD_CONFIG } from '../ads/constants';
import {
  trackBoosterCollected,
  trackCloseDodge,
  trackContinueDeclined,
  trackContinueOffered,
  trackContinueUsed,
  trackDebuffCollected,
  trackGameEnded,
  trackGameStarted,
  trackRatingPrompt,
  trackTaskComplete,
} from '../analytics';
import { audioManager } from '../audio/audioManager';
import { getRemoteFlags, isUITest } from '../config/flags';
import { themed } from '../const/colors';
import { PLAYER_COLORS } from '../cosmetics/constants';
import { Booster } from '../entity/Booster';
import { Debuff } from '../entity/Debuff';
import { Enemy } from '../entity/Enemy';
import { Explosion } from '../entity/Explosion';
import { GameBackground } from '../entity/GameBackground';
import { Player } from '../entity/Player';
import { ContinueModal } from '../game/ContinueModal';
import { GAME } from '../game/constants';
import { GameEngine, type GameEventCallback, type GameOverData } from '../game/GameEngine';
import { type FatalHazard, GameOverModal } from '../game/GameOverModal';
import { HardwareInput } from '../game/HardwareInput';
import type {
  ActiveEffects,
  Booster as BoosterType,
  Debuff as DebuffType,
  Enemy as EnemyType,
} from '../game/types';
import { submitGameScore } from '../services/gameServices';
import { useAdStore } from '../state/adStore';
import { useCosmeticStore } from '../state/cosmeticStore';
import { useFeatureFlags } from '../state/featureFlagStore';
import { useHighscoreStore } from '../state/highscoreStore';
import { usePurchaseStore } from '../state/purchaseStore';
import { useSettingsStore } from '../state/settingsStore';
import { calculateShardsFromScore, useShardStore } from '../state/shardStore';
import { ChromeText } from '../ui';
import { usePaywall } from '../ui/Paywall';
import { useTrackingExplanation } from '../ui/TrackingExplanation';

type RootStackParamList = {
  MainMenu: undefined;
  Play: undefined;
  Settings: undefined;
};

interface PlayScreenProps {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Play'>;
}

type RunState = ReturnType<typeof useRunState>;
type GamePresentationState = ReturnType<typeof useGamePresentationState>;
function usePlayScreen({ navigation }: PlayScreenProps) {
  const runState = useRunState();
  const gamePresentationState = useGamePresentationState();
  const handleActualGameOver = useRunCompletion(runState, gamePresentationState);
  useEngineLifecycle(runState, gamePresentationState, handleActualGameOver);
  useScoreAndHandedness(runState, gamePresentationState);
  const touch = useTouchControls(runState, gamePresentationState);
  const continues = useContinueControls(runState, gamePresentationState, handleActualGameOver);
  const retry = useRetryControls(runState, gamePresentationState, navigation);
  const gameAreaContent = (
    <PlayArena
      runState={runState}
      gamePresentationState={gamePresentationState}
      start={touch.handleStart}
      finish={touch.handleFingerLift}
    />
  );
  return {
    ...runState,
    ...gamePresentationState,
    ...touch,
    ...continues,
    ...retry,
    gameAreaContent,
  };
}

export const PlayScreen: React.FC<PlayScreenProps> = (props) => {
  const context = usePlayScreen(props);
  const view = context;

  return (
    <PlayContainer
      gesture={view.gesture}
      setScreenSize={view.setScreenSize}
      gameAreaContent={view.gameAreaContent}
      hasStarted={view.hasStarted}
      isGameOver={view.isGameOver}
      settlingRun={view.settlingRun}
      t={view.t}
      showContinueModal={view.showContinueModal}
      canUseContinue={view.canUseContinue}
      handleContinue={view.handleContinue}
      handleDeclineContinue={view.handleDeclineContinue}
      score={view.score}
      bestScore={view.bestScore}
      fatalHazard={view.fatalHazard}
      passedBest={view.passedBest}
      shardsEarned={view.shardsEarned}
      handleRetry={view.handleRetry}
      handleBackToMenu={view.handleBackToMenu}
    />
  );
};

const layout = StyleSheet.create({
  gameArea: {
    flex: 1,
  },
  effectsContainer: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
});
const useStyles = themed((colors) => ({
  ...layout,
  container: { flex: 1, backgroundColor: colors.backgroundDeep },
  scoreContainer: {
    backgroundColor: colors.backgroundDeep,
    alignSelf: 'center',
    position: 'absolute',
    top: 0,
    alignItems: 'center',
    zIndex: 10,
    overflow: 'visible',
  },
  bestScore: { fontSize: 14, color: colors.textMuted, marginTop: 2 },
  bestScorePassed: { color: colors.accent, fontWeight: 'bold' },
  shieldBadge: {
    backgroundColor: colors.backgroundPanel,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 0,
    borderWidth: 1,
    borderColor: colors.textPrimary,
    elevation: 4,
  },
  shieldIcon: { fontSize: 14, fontWeight: 'bold', color: colors.textPrimary },
  multiplierBadge: {
    backgroundColor: colors.backgroundPanel,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 0,
    borderWidth: 1,
    borderColor: colors.accent,
    elevation: 4,
  },
  multiplierIcon: { fontSize: 14, fontWeight: 'bold', color: colors.accent },
  enlargeBadge: {
    backgroundColor: colors.backgroundPanel,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 0,
    borderWidth: 1,
    borderColor: colors.textPrimary,
    elevation: 4,
  },
  enlargeIcon: { fontSize: 14, fontWeight: 'bold', color: colors.textPrimary },
  startOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.pauseOverlay,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 100,
    elevation: 100,
    overflow: 'visible',
  },
}));

type LiveGame = {
  runState: RunState;
  gamePresentationState: GamePresentationState;
  handleActualGameOver: () => Promise<void>;
};
function useEngineLifecycle(
  runState: RunState,
  gamePresentationState: GamePresentationState,
  handleActualGameOver: () => Promise<void>,
) {
  const latest = useRef({ runState, gamePresentationState, handleActualGameOver });
  latest.current = { runState, gamePresentationState, handleActualGameOver };
  const { width, height } = gamePresentationState.screenSize;
  const { handedness } = runState;
  const engineRef = gamePresentationState.gameEngine;
  useEffect(() => {
    const { width, height } = latest.current.gamePresentationState.screenSize;
    const engine = new GameEngine(width, height, latest.current.runState.handedness);
    engineRef.current = engine;
    engine.setEventCallback((...event) => handleEngineEvent(engine, latest.current, event));
    engine.start();
    const interval = setInterval(
      () => syncGameFrame(engine, latest.current.gamePresentationState),
      16,
    );
    return () => {
      clearInterval(interval);
      engine.stop();
    };
  }, [engineRef]);
  useEffect(() => {
    engineRef.current?.resize(width, height);
    const position = engineRef.current?.getState().playerPosition;
    if (position) {
      latest.current.gamePresentationState.playerX.value = position.x;
      latest.current.gamePresentationState.playerY.value = position.y;
    }
    engineRef.current?.setHandedness(handedness);
  }, [width, height, handedness, engineRef]);
}
function handleEngineEvent(
  engine: GameEngine,
  live: LiveGame,
  [event, data]: Parameters<GameEventCallback>,
) {
  switch (event) {
    case 'gameOver':
      showGameDeath(engine, live, data);
      break;
    case 'scoreUpdate':
      live.runState.setScore(data);
      break;
    case 'stateChange':
      live.runState.setHasStarted(engine.getState().hasStarted);
      break;
    case 'closeDodge':
      trackCloseDodge({ enemy_tier: data });
      break;
    case 'debuffCollected':
      trackDebuffCollected({ debuff_type: data });
      break;
    case 'boosterCollected':
      trackBoosterCollected({ booster_type: data });
      break;
  }
}
function showGameDeath(
  engine: GameEngine,
  { runState: run, gamePresentationState: game, handleActualGameOver }: LiveGame,
  data: GameOverData,
) {
  run.setFatalHazard({
    ...data,
    seconds: Math.max(
      0,
      Math.round(engine.getState().playTime / 1000) - useFeatureFlags.getState().startAtSeconds,
    ),
    theme: run.equipped.enemyTheme,
  });
  game.fatalHazardRef.current = data;
  if (run.sfxEnabled) void audioManager.playGameOver();
  if (run.hapticsEnabled) void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
  const hasCollision = data.collisionPosition != null;
  if (hasCollision) {
    if (run.sfxEnabled) void audioManager.playExplosion();
    game.setExplosion({
      id: Date.now().toString(),
      x: game.playerX.value,
      y: game.playerY.value,
      color: PLAYER_COLORS[run.equipped.playerColor].hex,
    });
  }
  setTimeout(
    () => {
      if (run.canUseContinue() && adManager.isRewardedReady()) {
        run.setPendingGameOver(true);
        trackContinueOffered({ score_at_continue: engine.getState().score });
        run.setShowContinueModal(true);
      } else void handleActualGameOver();
    },
    hasCollision ? 1500 : 0,
  );
}
function syncGameFrame(engine: GameEngine, game: GamePresentationState) {
  const state = engine.getState();
  if (!state.isRunning || state.isPaused) return;
  for (const enemy of state.enemies)
    if (!game.enemies.some((old) => old.id === enemy.id)) game.newEnemyIds.current.add(enemy.id);
  for (const booster of state.boosters)
    if (!game.boosters.some((old) => old.id === booster.id))
      game.newBoosterIds.current.add(booster.id);
  for (const debuff of state.debuffs)
    if (!game.debuffs.some((old) => old.id === debuff.id)) game.newDebuffIds.current.add(debuff.id);
  game.setEnemies([...state.enemies]);
  game.setBoosters([...state.boosters]);
  game.setDebuffs([...state.debuffs]);
  game.setActiveEffects({ ...state.activeEffects });
  game.setCurrentTime(performance.now());
  setTimeout(() => {
    game.newEnemyIds.current.clear();
    game.newBoosterIds.current.clear();
    game.newDebuffIds.current.clear();
  }, 50);
}
function useRunCompletion(run: RunState, game: GamePresentationState) {
  return async () => {
    const engine = game.gameEngine.current;
    if (!engine || run.finalizedRun.current) return;
    run.finalizedRun.current = true;
    run.setSettlingRun(true);
    run.setIsGameOver(true);
    run.incrementDeathCount();
    trackTaskComplete();
    recordFinishedRun(engine, run, game);
    if (run.shouldShowInterstitial())
      await adManager.showInterstitial('game_over', run.markAdShown);
    await showPostRunPrompt();
    run.setSettlingRun(false);
    if (
      !useSettingsStore.getState().trackingExplained &&
      !useSettingsStore.getState().trackingDeferred &&
      !usePurchaseStore.getState().adsRemoved &&
      !isUITest()
    ) {
      useTrackingExplanation.getState().open();
    }
  };
}
function recordFinishedRun(engine: GameEngine, run: RunState, game: GamePresentationState) {
  const score = engine.getState().score;
  const highScore = score > useHighscoreStore.getState().getBestScore();
  if (score > 0) {
    run.addScore(score);
    void submitGameScore(score);
  }
  const enemy = game.fatalHazardRef.current?.enemy;
  trackGameEnded({
    score,
    duration_ms: Math.round(engine.getState().playTime),
    ...engine.getRunStats(),
    death_cause: game.fatalHazardRef.current?.collisionPosition ? 'collision' : 'finger_lift',
    death_tier: enemy?.speedTier ?? 'none',
    death_shape: enemy?.shape ?? 'none',
    continues_used: game.didUseContinueRef.current ? 1 : 0,
    high_score: highScore,
  });
  const shards = calculateShardsFromScore(score);
  game.setShardsEarned(shards);
  if (shards > 0) run.addShards(shards, 'score');
}
async function showPostRunPrompt() {
  const flags = getRemoteFlags();
  const state = useAdStore.getState();
  if (
    !isUITest() &&
    flags.rating_prompt_after_tasks > 0 &&
    state.policy.runs >= flags.rating_prompt_after_tasks &&
    !state.policy.ratingRequested &&
    (await StoreReview.isAvailableAsync())
  ) {
    state.markRatingRequested();
    try {
      await StoreReview.requestReview();
      trackRatingPrompt();
    } catch (error) {
      console.warn('Rating request unavailable', error);
    }
  } else if (
    flags.paywall_auto_after_tasks > 0 &&
    state.policy.runs === flags.paywall_auto_after_tasks &&
    !state.adsRemoved
  ) {
    usePaywall.getState().open('run_complete');
  }
}

function useRunState() {
  const { t } = useTranslation();
  const { handedness, sfxEnabled, hapticsEnabled } = useSettingsStore();
  const { addScore, getBestScore } = useHighscoreStore();
  const _adStore = useAdStore();
  const { equipped } = useCosmeticStore();
  const { addShards } = useShardStore();
  const bestScore = getBestScore();
  const [fatalHazard, setFatalHazard] = useState<FatalHazard | null>(null);
  const [score, setScore] = useState(0);
  const [hasStarted, setHasStarted] = useState(false);
  const [isGameOver, setIsGameOver] = useState(false);
  const [settlingRun, setSettlingRun] = useState(false);
  const finalizedRun = useRef(false);
  const [showContinueModal, setShowContinueModal] = useState(false);
  const [_pendingGameOver, setPendingGameOver] = useState(false);
  const showHitboxes = useFeatureFlags((state) => state.showHitboxes);
  return {
    t,
    handedness,
    sfxEnabled,
    hapticsEnabled,
    addScore,
    getBestScore,
    incrementDeathCount: _adStore.incrementDeathCount,
    resetRunState: _adStore.resetRunState,
    markAdShown: _adStore.markAdShown,
    markContinueUsed: _adStore.markContinueUsed,
    markRewardedWatched: _adStore.markRewardedWatched,
    shouldShowInterstitial: _adStore.shouldShowInterstitial,
    canUseContinue: _adStore.canUseContinue,
    equipped,
    addShards,
    bestScore,
    fatalHazard,
    setFatalHazard,
    score,
    setScore,
    hasStarted,
    setHasStarted,
    isGameOver,
    setIsGameOver,
    settlingRun,
    setSettlingRun,
    finalizedRun,
    showContinueModal,
    setShowContinueModal,
    setPendingGameOver,
    showHitboxes,
  };
}

const EMPTY_EFFECTS = {
  shield: { active: false, endTime: 0 },
  multiplier: { active: false, endTime: 0, value: 1 },
  enlarge: { active: false, endTime: 0, scale: 1 },
};
function useGamePresentationState() {
  const [enemies, setEnemies] = useState<EnemyType[]>([]);
  const [boosters, setBoosters] = useState<BoosterType[]>([]);
  const [debuffs, setDebuffs] = useState<DebuffType[]>([]);
  const [activeEffects, setActiveEffects] = useState<ActiveEffects>(EMPTY_EFFECTS);
  const [screenSize, setScreenSize] = useState({ width: 360, height: 640, x: 0, y: 0 });
  const [currentTime, setCurrentTime] = useState(performance.now());
  const [passedBest, setPassedBest] = useState(false);
  const [shardsEarned, setShardsEarned] = useState(0);
  const [explosion, setExplosion] = useState<{
    id: string;
    x: number;
    y: number;
    color: string;
  } | null>(null);
  const fatalHazardRef = useRef<GameOverData | null>(null);
  const didUseContinueRef = useRef(false);
  const playerX = useSharedValue(screenSize.width / 2);
  const playerY = useSharedValue(screenSize.height / 2);
  const gameEngine = useRef<GameEngine | null>(null);
  const newEnemyIds = useRef<Set<string>>(new Set());
  const newBoosterIds = useRef<Set<string>>(new Set());
  const newDebuffIds = useRef<Set<string>>(new Set());
  return {
    enemies,
    setEnemies,
    boosters,
    setBoosters,
    debuffs,
    setDebuffs,
    activeEffects,
    setActiveEffects,
    screenSize,
    setScreenSize,
    currentTime,
    setCurrentTime,
    passedBest,
    setPassedBest,
    shardsEarned,
    setShardsEarned,
    explosion,
    setExplosion,
    fatalHazardRef,
    didUseContinueRef,
    playerX,
    playerY,
    gameEngine,
    newEnemyIds,
    newBoosterIds,
    newDebuffIds,
  };
}

function useScoreAndHandedness(runState: RunState, gamePresentationState: GamePresentationState) {
  useEffect(() => {
    if (gamePresentationState.gameEngine.current) {
      gamePresentationState.gameEngine.current.setHandedness(runState.handedness);
    }
  }, [runState.handedness, gamePresentationState.gameEngine.current]);
  useEffect(() => {
    if (
      runState.score > runState.bestScore &&
      runState.bestScore > 0 &&
      !gamePresentationState.passedBest
    ) {
      gamePresentationState.setPassedBest(true);
    }
  }, [
    runState.score,
    runState.bestScore,
    gamePresentationState.passedBest,
    gamePresentationState.setPassedBest,
  ]);
}

function useTouchControls(runState: RunState, gamePresentationState: GamePresentationState) {
  const { playerX, playerY } = gamePresentationState;
  const handleStart = useCallback(() => {
    // Only track and reset stats if game hasn't started yet
    if (!gamePresentationState.gameEngine.current?.getState().hasStarted) {
      trackGameStarted({
        cosmetics: JSON.stringify(runState.equipped),
      });
      gamePresentationState.fatalHazardRef.current = null;
      gamePresentationState.didUseContinueRef.current = false;
    }
    gamePresentationState.gameEngine.current?.resume();
  }, [
    runState.equipped,
    gamePresentationState.gameEngine.current?.getState,
    gamePresentationState.fatalHazardRef,
    gamePresentationState.gameEngine.current?.resume,
    gamePresentationState.didUseContinueRef,
  ]);
  const handleFingerLift = useCallback(() => {
    // Only trigger game over if game has started
    if (gamePresentationState.gameEngine.current?.getState().hasStarted) {
      gamePresentationState.gameEngine.current?.triggerGameOver();
    }
  }, [
    gamePresentationState.gameEngine.current?.triggerGameOver,
    gamePresentationState.gameEngine.current?.getState,
  ]);
  const updatePlayerPosition = useCallback(
    (x: number, y: number) => {
      gamePresentationState.gameEngine.current?.setPlayerPosition(x, y);
    },
    [gamePresentationState.gameEngine.current?.setPlayerPosition],
  );
  const gesture = Gesture.Pan()
    .enabled(!runState.isGameOver && !runState.showContinueModal)
    .onBegin((e) => {
      if (e.numberOfPointers > 1) {
        runOnJS(handleFingerLift)();
        return;
      }
      playerX.value = e.x;
      playerY.value = e.y;
      runOnJS(updatePlayerPosition)(e.x, e.y);
      runOnJS(handleStart)();
    })
    .onUpdate((e) => {
      if (e.numberOfPointers > 1) {
        runOnJS(handleFingerLift)();
        return;
      }
      playerX.value = e.x;
      playerY.value = e.y;
      runOnJS(updatePlayerPosition)(e.x, e.y);
    })
    .onEnd(() => {
      runOnJS(handleFingerLift)();
    });

  return { gesture, handleStart, handleFingerLift };
}

function useContinueControls(
  runState: RunState,
  gamePresentationState: GamePresentationState,
  handleActualGameOver: () => Promise<void>,
) {
  const handleContinue = useCallback(() => {
    runState.setShowContinueModal(false);
    runState.setPendingGameOver(false);
    gamePresentationState.didUseContinueRef.current = true;
    const currentScore = gamePresentationState.gameEngine.current?.getState().score ?? 0;
    trackContinueUsed({
      method: 'rewarded_ad',
      score_at_continue: currentScore,
    });
    runState.markContinueUsed();
    runState.markRewardedWatched();
    gamePresentationState.gameEngine.current?.continueGame(AD_CONFIG.CONTINUE_SHIELD_DURATION);
  }, [
    runState.markContinueUsed,
    runState.markRewardedWatched,
    runState.setPendingGameOver,
    runState.setShowContinueModal,
    gamePresentationState.gameEngine.current?.getState,
    gamePresentationState.gameEngine.current?.continueGame,
    gamePresentationState.didUseContinueRef,
  ]);
  const handleDeclineContinue = useCallback(() => {
    trackContinueDeclined({
      score_at_continue: gamePresentationState.gameEngine.current?.getState().score ?? 0,
    });
    runState.setShowContinueModal(false);
    runState.setPendingGameOver(false);
    handleActualGameOver();
  }, [
    handleActualGameOver,
    runState.setShowContinueModal,
    runState.setPendingGameOver,
    gamePresentationState.gameEngine.current?.getState,
  ]);

  return { handleContinue, handleDeclineContinue };
}

function useRetryControls(
  runState: RunState,
  gamePresentationState: GamePresentationState,
  navigation: PlayScreenProps['navigation'],
) {
  const handleRetry = () => {
    if (runState.settlingRun) return;
    runState.finalizedRun.current = false;
    runState.resetRunState(); // Reset continue used and rewarded watched flags
    runState.setIsGameOver(false);
    runState.setShowContinueModal(false);
    runState.setPendingGameOver(false);
    runState.setHasStarted(false);
    runState.setScore(0);
    gamePresentationState.setEnemies([]);
    gamePresentationState.setBoosters([]);
    gamePresentationState.setDebuffs([]);
    gamePresentationState.setActiveEffects({
      shield: { active: false, endTime: 0 },
      multiplier: { active: false, endTime: 0, value: 1 },
      enlarge: { active: false, endTime: 0, scale: 1 },
    });
    gamePresentationState.setPassedBest(false);
    gamePresentationState.setShardsEarned(0);
    gamePresentationState.setExplosion(null);
    gamePresentationState.didUseContinueRef.current = false;
    gamePresentationState.newEnemyIds.current.clear();
    gamePresentationState.newBoosterIds.current.clear();
    gamePresentationState.newDebuffIds.current.clear();
    gamePresentationState.playerX.value = gamePresentationState.screenSize.width / 2;
    gamePresentationState.playerY.value = gamePresentationState.screenSize.height / 2;
    gamePresentationState.gameEngine.current?.start();
  };
  const handleBackToMenu = () => {
    if (runState.settlingRun) return;
    gamePresentationState.gameEngine.current?.stop();
    navigation.reset({
      index: 0,
      routes: [{ name: 'MainMenu' }],
    });
  };

  return { handleRetry, handleBackToMenu };
}

function PlayArena({
  start,
  finish,
  runState,
  gamePresentationState,
}: {
  runState: RunState;
  gamePresentationState: GamePresentationState;
  start: () => void;
  finish: () => void;
}) {
  const styles = useStyles();

  const showModal = runState.isGameOver || runState.showContinueModal;
  return (
    <Animated.View style={styles.gameArea} pointerEvents={showModal ? 'none' : 'auto'}>
      <HardwareInput
        start={start}
        finish={finish}
        engine={gamePresentationState.gameEngine}
        x={gamePresentationState.playerX}
        y={gamePresentationState.playerY}
        enabled={!showModal}
      />
      {/* Themed Background */}
      <GameBackground theme={runState.equipped.backgroundTheme} />

      {/* Score and Active Effects */}
      {runState.hasStarted && !showModal && (
        <PlayScoreContainer runState={runState} gamePresentationState={gamePresentationState} />
      )}

      <PlayEntities runState={runState} gamePresentationState={gamePresentationState} />
      {/* Player - hide when exploding */}
      {!gamePresentationState.explosion && (
        <Player
          showHitbox={runState.showHitboxes}
          x={gamePresentationState.playerX}
          y={gamePresentationState.playerY}
          hasShield={gamePresentationState.activeEffects.shield.active}
          scale={
            gamePresentationState.activeEffects.enlarge.active
              ? gamePresentationState.activeEffects.enlarge.scale
              : 1
          }
          shape={runState.equipped.playerShape}
          colorId={runState.equipped.playerColor}
          trail={runState.equipped.playerTrail}
          glow={runState.equipped.playerGlow}
        />
      )}

      {/* Explosion */}
      {gamePresentationState.explosion && (
        <Explosion
          key={gamePresentationState.explosion.id}
          x={gamePresentationState.explosion.x}
          y={gamePresentationState.explosion.y}
          color={gamePresentationState.explosion.color}
        />
      )}
    </Animated.View>
  );
}

function PlayScoreContainer({
  runState,
  gamePresentationState,
}: {
  runState: RunState;
  gamePresentationState: GamePresentationState;
}) {
  const styles = useStyles();

  return (
    <View style={styles.scoreContainer}>
      <ChromeText size={28}>{runState.score.toString()}</ChromeText>
      {runState.bestScore > 0 && runState.hasStarted && !runState.isGameOver && (
        <Text
          style={[styles.bestScore, gamePresentationState.passedBest && styles.bestScorePassed]}
        >
          {gamePresentationState.passedBest ? 'New best' : `Best: ${runState.bestScore}`}
        </Text>
      )}
      <View style={styles.effectsContainer}>
        {gamePresentationState.activeEffects.shield.active && (
          <View style={styles.shieldBadge}>
            <Text style={styles.shieldIcon}>{'\u25CB'}</Text>
          </View>
        )}
        {gamePresentationState.activeEffects.multiplier.active && (
          <View style={styles.multiplierBadge}>
            <Text style={styles.multiplierIcon}>
              x{gamePresentationState.activeEffects.multiplier.value}
            </Text>
          </View>
        )}
        {gamePresentationState.activeEffects.enlarge.active && (
          <View style={styles.enlargeBadge}>
            <Text style={styles.enlargeIcon}>{'↑'}</Text>
          </View>
        )}
      </View>
    </View>
  );
}

function PlayContainer({
  setScreenSize,
  gesture,
  gameAreaContent,
  hasStarted,
  isGameOver,
  settlingRun,
  t,
  showContinueModal,
  canUseContinue,
  handleContinue,
  handleDeclineContinue,
  score,
  bestScore,
  fatalHazard,
  passedBest,
  shardsEarned,
  handleRetry,
  handleBackToMenu,
}: Pick<
  ReturnType<typeof usePlayScreen>,
  | 'setScreenSize'
  | 'gesture'
  | 'gameAreaContent'
  | 'hasStarted'
  | 'isGameOver'
  | 'settlingRun'
  | 't'
  | 'showContinueModal'
  | 'canUseContinue'
  | 'handleContinue'
  | 'handleDeclineContinue'
  | 'score'
  | 'bestScore'
  | 'fatalHazard'
  | 'passedBest'
  | 'shardsEarned'
  | 'handleRetry'
  | 'handleBackToMenu'
>) {
  const styles = useStyles();

  return (
    <View testID="play.screen" style={styles.container}>
      <SafeAreaView style={{ flex: 1 }}>
        <GestureHandlerRootView
          onLayout={({ nativeEvent: { layout } }) =>
            setScreenSize((previous) =>
              previous.width === layout.width &&
              previous.height === layout.height &&
              previous.x === layout.x &&
              previous.y === layout.y
                ? previous
                : layout,
            )
          }
          style={{
            flex: 1,
            width: '100%',
            maxWidth: 720,
            maxHeight: 960,
            alignSelf: 'center',
            marginVertical: 'auto',
            overflow: 'hidden',
          }}
        >
          <GestureDetector gesture={gesture}>{gameAreaContent}</GestureDetector>

          {/* Start Overlay - only shown before game starts */}
          {!hasStarted && !isGameOver && (
            <View style={styles.startOverlay} pointerEvents="none">
              <ChromeText size={28} style={{ marginTop: 128 }}>
                {t('play.touchToStart')}
              </ChromeText>
            </View>
          )}
        </GestureHandlerRootView>
      </SafeAreaView>

      {/* Modals outside GestureHandlerRootView for proper touch handling */}
      <ContinueModal
        visible={showContinueModal}
        canContinue={canUseContinue()}
        onContinue={handleContinue}
        onDecline={handleDeclineContinue}
      />

      <GameOverModal
        visible={isGameOver && !showContinueModal}
        busy={settlingRun}
        score={score}
        bestScore={bestScore}
        fatalHazard={fatalHazard}
        isNewBest={passedBest}
        shardsEarned={shardsEarned}
        onRetry={handleRetry}
        onMenu={handleBackToMenu}
      />
    </View>
  );
}

function PlayEntities({
  runState,
  gamePresentationState,
}: {
  runState: RunState;
  gamePresentationState: GamePresentationState;
}) {
  return (
    <>
      {/* Boosters */}
      {gamePresentationState.boosters.map((booster) => {
        const age = gamePresentationState.currentTime - booster.spawnTime;
        const ttlPercent = Math.max(0, 1 - age / GAME.BOOSTER_TTL);
        return (
          <Booster
            key={booster.id}
            x={booster.position.x}
            y={booster.position.y}
            type={booster.type}
            ttlPercent={ttlPercent}
            isNew={gamePresentationState.newBoosterIds.current.has(booster.id)}
          />
        );
      })}

      {/* Debuffs */}
      {gamePresentationState.debuffs.map((debuff) => {
        const age = gamePresentationState.currentTime - debuff.spawnTime;
        const ttlPercent = Math.max(0, 1 - age / GAME.DEBUFF_TTL);
        return (
          <Debuff
            key={debuff.id}
            x={debuff.position.x}
            y={debuff.position.y}
            type={debuff.type}
            ttlPercent={ttlPercent}
            isNew={gamePresentationState.newDebuffIds.current.has(debuff.id)}
          />
        );
      })}

      {/* Enemies */}
      {gamePresentationState.enemies.map((enemy) => {
        const age = gamePresentationState.currentTime - enemy.spawnTime;
        const ttlPercent = Math.max(0, 1 - age / GAME.ENEMY_MAX_TTL);
        return (
          <Enemy
            key={enemy.id}
            x={enemy.position.x}
            y={enemy.position.y}
            speedTier={enemy.speedTier}
            shape={enemy.shape}
            colorVariant={enemy.colorVariant}
            showHitbox={runState.showHitboxes}
            ttlPercent={ttlPercent}
            isNew={gamePresentationState.newEnemyIds.current.has(enemy.id)}
            theme={runState.equipped.enemyTheme}
          />
        );
      })}
    </>
  );
}
