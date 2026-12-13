import {
  telemetry as nativeTelemetry,
  type Telemetry,
} from '@lior-apps/app-kit/analytics-react-native';
import { telemetry as webTelemetry } from '@lior-apps/app-kit/analytics-web';
import { firebaseWebConfig, isFirebaseWebConfigured } from '../firebase/web';
import { warn } from '../utils/diagnostics';
import { isWeb } from '../utils/environment';
import { analyticsConfig } from './config';
import type { AnalyticsProvider } from './provider';

let analytics: Telemetry | null = null;

function getAnalytics() {
  if (!analyticsConfig.enabled || analytics) return analytics;
  try {
    if (isWeb && !isFirebaseWebConfigured()) {
      warn('[Analytics] Firebase web config not set up');
      return null;
    }
    analytics = isWeb ? webTelemetry(firebaseWebConfig) : nativeTelemetry();
  } catch (error) {
    warn('[Analytics] Firebase SDK not available:', error);
  }
  return analytics;
}

export const firebaseProvider: AnalyticsProvider = {
  name: 'firebase',
  init() {
    getAnalytics();
  },
  track: (name, props) => getAnalytics()?.logEvent(name, props),
  screen: (name, props) =>
    getAnalytics()?.logEvent('screen_view', { ...props, screen_name: name, screen_class: name }),
  async identify(userId, traits) {
    await getAnalytics()?.setUserId(userId);
    await firebaseProvider.setUserProperties(traits);
  },
  async setUserProperties(props) {
    for (const [name, value] of Object.entries(props)) {
      try {
        await getAnalytics()?.setUserProperty(name, String(value));
      } catch (error) {
        warn(`[Analytics] Failed to set user property ${name}:`, error);
      }
    }
  },
  reset: () => getAnalytics()?.resetAnalyticsData(),
};
