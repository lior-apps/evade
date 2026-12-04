import { Platform } from 'react-native';

export const AD_UNIT_IDS = {
  interstitial: __DEV__
    ? Platform.OS === 'ios'
      ? 'ca-app-pub-3940256099942544/4411468910'
      : 'ca-app-pub-3940256099942544/1033173712'
    : Platform.OS === 'ios'
      ? process.env.EXPO_PUBLIC_ADMOB_IOS_INTERSTITIAL_ID
      : process.env.EXPO_PUBLIC_ADMOB_ANDROID_INTERSTITIAL_ID,
  rewarded: __DEV__
    ? Platform.OS === 'ios'
      ? 'ca-app-pub-3940256099942544/1712485313'
      : 'ca-app-pub-3940256099942544/5224354917'
    : Platform.OS === 'ios'
      ? process.env.EXPO_PUBLIC_ADMOB_IOS_REWARDED_ID
      : process.env.EXPO_PUBLIC_ADMOB_ANDROID_REWARDED_ID,
} as const;

export const AD_CONFIG = {
  DEATHS_BETWEEN_ADS: 3, // Show interstitial every 3 deaths
  FIRST_AD_AFTER_DEATHS: 2, // No ad on first death, start counting from 2nd
  CONTINUE_SHIELD_DURATION: 2000, // 2 seconds of shield after continue
} as const;
