import { warn } from '../utils/diagnostics';
import { isWeb } from '../utils/environment';
import { analyticsConfig } from './config';
import type { AnalyticsProvider } from './provider';

// Type definitions for Firebase Analytics
type FirebaseAnalyticsNative = typeof import('@react-native-firebase/analytics').default;
type FirebaseAnalyticsWeb = ReturnType<typeof import('firebase/analytics').getAnalytics>;

let nativeAnalytics: FirebaseAnalyticsNative | null = null;
let webAnalytics: FirebaseAnalyticsWeb | null = null;
let webApp: ReturnType<typeof import('firebase/app').initializeApp> | null = null;

// biome-ignore lint/style/noRestrictedImports: app-kit JS has no web analytics transport.
const webSdk = () => import('firebase/analytics');

async function getWebAnalytics(): Promise<FirebaseAnalyticsWeb | null> {
  if (!analyticsConfig.enabled) {
    return null;
  }

  if (webAnalytics) {
    return webAnalytics;
  }

  try {
    const { firebaseWebConfig, isFirebaseWebConfigured } = await import('../firebase/web');
    if (!isFirebaseWebConfigured()) {
      warn('[Analytics] Firebase web config not set up');
      return null;
    }

    const { initializeApp, getApps } = await import('firebase/app');
    const { getAnalytics } = await webSdk();

    // Initialize app if not already done
    if (getApps().length === 0) {
      webApp = initializeApp(firebaseWebConfig);
    } else {
      webApp = getApps()[0] ?? initializeApp(firebaseWebConfig);
    }

    webAnalytics = getAnalytics(webApp ?? undefined);
    return webAnalytics;
  } catch (error) {
    warn('[Analytics] Firebase web SDK not available:', error);
    return null;
  }
}

async function getNativeAnalytics(): Promise<FirebaseAnalyticsNative | null> {
  if (!analyticsConfig.enabled) {
    return null;
  }

  if (nativeAnalytics) {
    return nativeAnalytics;
  }

  try {
    const {
      getApps,
    }: typeof import('@react-native-firebase/app') = require('@react-native-firebase/app');
    if (!getApps().length) return null;
    nativeAnalytics = require('@react-native-firebase/analytics').default;
    return nativeAnalytics;
  } catch (error) {
    warn('[Analytics] Firebase native SDK not available:', error);
    return null;
  }
}

async function logEvent(eventName: string, params?: object): Promise<void> {
  try {
    if (isWeb) {
      const analytics = await getWebAnalytics();
      if (analytics) {
        const { logEvent: firebaseLogEvent } = await webSdk();
        firebaseLogEvent(analytics, eventName, params);
      }
    } else {
      const analytics = await getNativeAnalytics();
      if (analytics) {
        await analytics().logEvent(eventName, params);
      }
    }
  } catch (error) {
    warn(`[Analytics] Failed to log ${eventName}:`, error);
  }
}

async function setUserProperty(name: string, value: string | null): Promise<void> {
  try {
    if (isWeb) {
      const analytics = await getWebAnalytics();
      if (analytics) {
        const { setUserProperties } = await webSdk();
        setUserProperties(analytics, { [name]: value });
      }
    } else {
      const analytics = await getNativeAnalytics();
      if (analytics) {
        await analytics().setUserProperty(name, value);
      }
    }
  } catch (error) {
    warn(`[Analytics] Failed to set user property ${name}:`, error);
  }
}

export const firebaseProvider: AnalyticsProvider = {
  name: 'firebase',
  init: async () => {
    if (isWeb) await getWebAnalytics();
    else await getNativeAnalytics();
  },
  track: logEvent,
  screen: (name, props) =>
    logEvent('screen_view', { ...props, screen_name: name, screen_class: name }),
  async identify(userId, traits) {
    if (isWeb) {
      const analytics = await getWebAnalytics();
      if (analytics) (await webSdk()).setUserId(analytics, userId);
    } else {
      const analytics = await getNativeAnalytics();
      if (analytics) await analytics().setUserId(userId);
    }
    await firebaseProvider.setUserProperties(traits);
  },
  async setUserProperties(props) {
    for (const [name, value] of Object.entries(props)) await setUserProperty(name, String(value));
  },
  async reset() {
    if (isWeb) {
      const analytics = await getWebAnalytics();
      if (analytics) (await webSdk()).setUserId(analytics, null);
    } else {
      const analytics = await getNativeAnalytics();
      if (analytics) await analytics().resetAnalyticsData();
    }
  },
};
