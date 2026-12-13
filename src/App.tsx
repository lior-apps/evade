import { warn } from './utils/diagnostics';
import './i18n';
import {
  createNavigationContainerRef,
  DarkTheme,
  DefaultTheme,
  NavigationContainer,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import Constants from 'expo-constants';
import { useFonts } from 'expo-font';
import * as NavigationBar from 'expo-navigation-bar';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Appearance, AppState, Platform, useColorScheme } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { initializeAccounts } from './account/account';
import { adManager } from './ads/adManager';
import {
  BUILD_VARIANT,
  initAnalytics,
  setUserProperties,
  trackAppBackgrounded,
  trackAppForegrounded,
  trackAppOpened,
  trackFeatureFlagChanged,
  trackScreen,
  trackSettingChanged,
  trackSoundtrackChanged,
} from './analytics';
import { audioManager } from './audio/audioManager';
import { initializeFlags, isUITest } from './config/flags';
import { palettes, resolveScheme, SchemeContext, useColors } from './const/colors';
import { iapManager } from './iap/iapManager';
import { HighScoresScreen } from './screen/HighScores';
import { InstructionsScreen } from './screen/Instructions';
import { MainMenuScreen } from './screen/MainMenu';
import { PlayScreen } from './screen/Play';
import { SettingsScreen } from './screen/Settings';
import { ShopScreen } from './screen/Shop';
import { TutorialScreen } from './screen/Tutorial';
import { useAdStore } from './state/adStore';
import { DEFAULT_FLAGS, useFeatureFlags } from './state/featureFlagStore';
import { useHighscoreStore } from './state/highscoreStore';
import { usePurchaseStore } from './state/purchaseStore';
import { useSettingsStore } from './state/settingsStore';
import { Paywall } from './ui/Paywall';
import { ShakeFeedbackModal } from './ui/ShakeFeedback';
import { TrackingExplanationModal } from './ui/TrackingExplanation';

type RootStackParamList = {
  MainMenu: undefined;
  Play: undefined;
  Settings: undefined;
  HighScores: undefined;
  Instructions: { fromFirstPlay?: boolean };
  Shop: undefined;
  Tutorial: { replay?: boolean } | undefined;
  Debug: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

void SplashScreen.preventAutoHideAsync().catch(warn);

function useSettingsHydrated() {
  const [settingsHydrated, setSettingsHydrated] = useState(() =>
    useSettingsStore.persist.hasHydrated(),
  );

  useEffect(() => {
    if (useSettingsStore.persist.hasHydrated()) {
      setSettingsHydrated(true);
      return;
    }
    return useSettingsStore.persist.onFinishHydration(() => {
      setSettingsHydrated(true);
    });
  }, []);

  return settingsHydrated;
}

function NavigationStack({ initialRouteName }: { initialRouteName: 'MainMenu' | 'Tutorial' }) {
  const colors = useColors();
  return (
    <Stack.Navigator
      initialRouteName={initialRouteName}
      screenOptions={{
        headerShown: false,
        orientation: Platform.OS === 'ios' ? 'all' : 'default',
        contentStyle: { backgroundColor: colors.backgroundDeep },
      }}
    >
      <Stack.Screen
        name="Tutorial"
        component={TutorialScreen}
        options={{ animation: 'fade', gestureEnabled: false }}
      />
      <Stack.Screen name="MainMenu" component={MainMenuScreen} options={{ animation: 'fade' }} />
      <Stack.Screen
        name="Play"
        component={PlayScreen}
        options={{ animation: 'fade', gestureEnabled: false }}
      />
      <Stack.Screen
        name="Settings"
        component={SettingsScreen}
        options={{ animation: 'slide_from_right' }}
      />
      {__DEV__ && (
        <Stack.Screen
          name="Debug"
          component={require('./screen/Debug').DebugScreen}
          options={{ animation: 'slide_from_right' }}
        />
      )}
      <Stack.Screen
        name="HighScores"
        component={HighScoresScreen}
        options={{ animation: 'slide_from_right' }}
      />
      <Stack.Screen
        name="Instructions"
        component={InstructionsScreen}
        options={{ animation: 'slide_from_right' }}
      />
      <Stack.Screen
        name="Shop"
        component={ShopScreen}
        options={{ animation: 'slide_from_right' }}
      />
    </Stack.Navigator>
  );
}

const LINKING = {
  prefixes: ['evade://'],
  config: {
    initialRouteName: 'MainMenu' as const,
    screens: { Settings: 'settings/account', Play: 'play' },
  },
};

function useAccounts() {
  useEffect(() => {
    let disposed = false;
    let stop = () => {};
    void initializeAccounts()
      .then((cleanup) => {
        if (disposed) cleanup();
        else stop = cleanup;
      })
      .catch(warn);
    return () => {
      disposed = true;
      stop();
    };
  }, []);
}
function useNavigationTracking() {
  const navigationRef = useRef(createNavigationContainerRef<RootStackParamList>()).current;
  const lastScreen = useRef<string | undefined>(undefined);
  const onNavigationChange = () => {
    const name = navigationRef.getCurrentRoute()?.name;
    if (name && name !== lastScreen.current) {
      void trackScreen(name);
      lastScreen.current = name;
    }
  };
  return { navigationRef, onNavigationChange };
}
function useAppearance(fontsReady: boolean) {
  const hydrated = useSettingsHydrated();
  const mode = useSettingsStore((state) => state.appearance);
  const scheme = resolveScheme(mode, useColorScheme());
  const colors = palettes[scheme];
  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  const ready = hydrated && fontsReady;
  useLayoutEffect(() => {
    if (!ready) return;
    if (Platform.OS === 'web') document.documentElement.style.colorScheme = scheme;
    else Appearance.setColorScheme(mode === 'system' ? null : mode);
    if (Platform.OS === 'android') NavigationBar.setStyle(scheme);
    void SystemUI.setBackgroundColorAsync(colors.backgroundDeep).catch(warn);
  }, [ready, mode, scheme, colors]);

  return { ready, scheme, colors, base };
}
export default function App() {
  useAccounts();
  const { navigationRef, onNavigationChange } = useNavigationTracking();
  const [fontsLoaded, fontError] = useFonts({
    HazardDisplay: require('../assets/fonts/BarlowCondensed-Bold.ttf'),
  });
  const { adsRemoved } = usePurchaseStore();
  const { setAdsRemoved } = useAdStore();

  useAnalyticsStartup();

  useAnalyticsSubscriptions();

  useStoreStartup();

  useOwnershipSync(setAdsRemoved, adsRemoved);

  useAudioSync();

  const { ready, scheme, colors, base } = useAppearance(fontsLoaded || !!fontError);
  if (!ready) return null;
  const initialRouteName =
    isUITest() || useSettingsStore.getState().hasSeenTutorial ? 'MainMenu' : 'Tutorial';

  return (
    <SchemeContext.Provider value={scheme}>
      <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.backgroundDeep }}>
        <NavigationContainer
          theme={{
            ...base,
            colors: {
              ...base.colors,
              background: colors.backgroundDeep,
              card: colors.backgroundPanel,
              text: colors.textPrimary,
              border: colors.gridLines,
              primary: colors.accent,
              notification: colors.danger,
            },
          }}
          linking={LINKING}
          ref={navigationRef}
          onReady={() => {
            onNavigationChange();
            SplashScreen.hide();
          }}
          onStateChange={onNavigationChange}
        >
          <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
          <NavigationStack initialRouteName={initialRouteName} />
          <Paywall />
          <ShakeFeedbackModal />
          <TrackingExplanationModal />
        </NavigationContainer>
      </GestureHandlerRootView>
    </SchemeContext.Provider>
  );
}

function useAudioSync() {
  useEffect(() => {
    const syncAudio = () => {
      if (!useSettingsStore.persist.hasHydrated()) return;
      const settings = useSettingsStore.getState();
      audioManager.setSfxEnabled(settings.sfxEnabled);
      void audioManager.setMusic(settings.soundtrack, settings.musicEnabled);
    };
    const unsubscribe = useSettingsStore.subscribe(syncAudio);
    const unsubscribeHydration = useSettingsStore.persist.onFinishHydration(syncAudio);
    const appState = AppState.addEventListener('change', (state) => {
      void audioManager.setAppActive(state === 'active');
    });
    void audioManager.setAppActive(AppState.currentState === 'active');
    syncAudio();
    return () => {
      unsubscribe();
      unsubscribeHydration();
      appState.remove();
      void audioManager.unload();
    };
  }, []);
}

function useOwnershipSync(setAdsRemoved: (removed: boolean) => void, adsRemoved: boolean) {
  useEffect(() => {
    // Sync purchase state to ad store
    setAdsRemoved(adsRemoved);
    adManager.setAdsRemoved(adsRemoved);
  }, [adsRemoved, setAdsRemoved]);
}

function useStoreStartup() {
  useEffect(() => {
    let disposed = false;
    let cancelHydration: (() => void) | undefined;
    const initialize = async () => {
      if (!usePurchaseStore.persist.hasHydrated()) {
        await new Promise<void>((resolve) => {
          cancelHydration = usePurchaseStore.persist.onFinishHydration(() => {
            cancelHydration?.();
            cancelHydration = undefined;
            resolve();
          });
        });
      }
      if (disposed) return;
      adManager.setAdsRemoved(usePurchaseStore.getState().adsRemoved);
      await iapManager.initialize();
      if (disposed) return;
      adManager.setAdsRemoved(usePurchaseStore.getState().adsRemoved);
      if (iapManager.entitlementLookupCompleted() && useSettingsStore.getState().trackingExplained)
        await adManager.initialize();
    };
    void initialize().catch((error: unknown) => warn('Store/ad initialization failed:', error));
    return () => {
      disposed = true;
      cancelHydration?.();
      adManager.destroy();
    };
  }, []);
}

function useAnalyticsSubscriptions() {
  useEffect(() => {
    const subscriptions = [
      useSettingsStore.subscribe((state, previous) => {
        syncProperties();
        if (!useSettingsStore.persist.hasHydrated()) return;
        const keys = [
          'handedness',
          'musicEnabled',
          'soundtrack',
          'sfxEnabled',
          'hapticsEnabled',
          'hasSeenTutorial',
        ] as const;
        for (const key of keys) {
          if (state[key] === previous[key]) continue;
          const values = { old_value: String(previous[key]), new_value: String(state[key]) };
          trackSettingChanged({
            setting: key.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`),
            ...values,
          });
          if (key === 'soundtrack') trackSoundtrackChanged(values);
        }
      }),
      usePurchaseStore.subscribe(syncProperties),
      useHighscoreStore.subscribe(syncProperties),
      useFeatureFlags.subscribe((state, previous) => {
        if (!useFeatureFlags.persist.hasHydrated()) return;
        for (const key of Object.keys(DEFAULT_FLAGS).filter(
          (key): key is keyof typeof DEFAULT_FLAGS => key in DEFAULT_FLAGS,
        )) {
          if (typeof state[key] === 'function' || state[key] === previous[key]) continue;
          trackFeatureFlagChanged({
            flag: key.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`),
            old_value: previous[key],
            new_value: state[key],
          });
        }
      }),
    ];
    syncProperties();
    let previous = AppState.currentState;
    const listener = AppState.addEventListener('change', (state) => {
      if (state === 'background' && previous !== 'background') trackAppBackgrounded();
      if (state === 'active' && previous !== 'active') trackAppForegrounded();
      previous = state;
    });
    return () => {
      for (const unsubscribe of subscriptions) unsubscribe();
      listener.remove();
    };
  }, []);
}

function useAnalyticsStartup() {
  useEffect(() => {
    const setupAnalytics = async () => {
      await initAnalytics();
      trackAppOpened({
        source: 'cold',
        app_version: Constants.expoConfig?.version ?? '1.0.0',
      });
    };
    setupAnalytics();
    const beginSession = () => useAdStore.getState().beginSession();
    let stopSessionHydration = () => {};
    if (useAdStore.persist.hasHydrated()) beginSession();
    else stopSessionHydration = useAdStore.persist.onFinishHydration(beginSession);
    let disposed = false;
    let stop = () => {};
    void initializeFlags().then((unsubscribe) => {
      if (disposed) unsubscribe();
      else stop = unsubscribe;
    });
    return () => {
      disposed = true;
      stopSessionHydration();
      stop();
    };
  }, []);
}

function syncProperties() {
  const settings = useSettingsStore.getState();
  const best = useHighscoreStore.getState().getBestScore();
  void setUserProperties({
    build_variant: BUILD_VARIANT,
    app_version: Constants.expoConfig?.version ?? '1.0.0',
    platform: Platform.OS,
    handedness: settings.handedness,
    soundtrack: settings.soundtrack,
    plan: usePurchaseStore.getState().adsRemoved ? 'removeads' : 'free',
    has_removed_ads: usePurchaseStore.getState().adsRemoved,
    high_score_bucket: scoreBucket(best),
  });
}

function scoreBucket(best: number): string {
  if (best === 0) return '0';
  if (best < 100) return '1_99';
  if (best < 1000) return '100_999';
  return '1000_plus';
}
