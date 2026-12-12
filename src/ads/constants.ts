import { Platform } from 'react-native';

// Release builds reject Google's sample publisher even when supplied through config.
export function productionAndroidUnit(unit: string | undefined): string | undefined {
  const app =
    process.env.EXPO_PUBLIC_ADMOB_ANDROID_APP_ID || 'ca-app-pub-4529248472834919~3403958618';
  return app &&
    /^ca-app-pub-\d+~\d+$/.test(app) &&
    !app.includes('3940256099942544') &&
    unit &&
    /^ca-app-pub-\d+\/\d+$/.test(unit) &&
    !unit.includes('3940256099942544')
    ? unit
    : undefined;
}

const releaseUnits = Platform.select({
  ios: {
    interstitial: 'ca-app-pub-4529248472834919/1993519072',
    rewarded: 'ca-app-pub-4529248472834919/6035484671',
  },
  default: {
    interstitial: productionAndroidUnit(
      process.env.EXPO_PUBLIC_ADMOB_ANDROID_INTERSTITIAL_ID ||
        'ca-app-pub-4529248472834919/4525468594',
    ),
    rewarded: productionAndroidUnit(
      process.env.EXPO_PUBLIC_ADMOB_ANDROID_REWARDED_ID || 'ca-app-pub-4529248472834919/8408873284',
    ),
  },
});
export const AD_UNIT_IDS = __DEV__
  ? {
      interstitial: Platform.select({
        ios: 'ca-app-pub-3940256099942544/4411468910',
        default: 'ca-app-pub-3940256099942544/1033173712',
      }),
      rewarded: Platform.select({
        ios: 'ca-app-pub-3940256099942544/1712485313',
        default: 'ca-app-pub-3940256099942544/5224354917',
      }),
    }
  : releaseUnits;

export const AD_CONFIG = {
  CONTINUE_SHIELD_DURATION: 2000, // 2 seconds of shield after continue
} as const;
