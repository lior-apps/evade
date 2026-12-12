const fs = require('node:fs');
const path = require('node:path');
const base = require('./app.json').expo;
const playGamesAppId = process.env.EXPO_PUBLIC_PLAY_GAMES_APP_ID;

const androidFirebase = path.join(__dirname, base.android.googleServicesFile);
const hasAndroidFirebase = fs.existsSync(androidFirebase);

module.exports = {
  ...base,
  android: {
    ...base.android,
    googleServicesFile: hasAndroidFirebase ? androidFirebase : undefined,
  },
  plugins: [
    './plugins/withIosSceneLifecycle',
    './plugins/withAndroidLaunchFlags',
    './plugins/withDevVariant',
    ...base.plugins.map(configurePlugin),
    [
      '@tubinex/expo-game-services',
      {
        ios: { enabled: true },
        android: { enabled: !!playGamesAppId, playGamesAppId },
      },
    ],
  ],
};

function configurePlugin(plugin) {
  if (plugin === '@react-native-firebase/app') return './plugins/withOptionalFirebase';
  if (!Array.isArray(plugin) || plugin[0] !== 'react-native-google-mobile-ads') return plugin;
  return [
    plugin[0],
    {
      ...plugin[1],
      delayAppMeasurementInit: true,
      androidAppId: process.env.EXPO_PUBLIC_ADMOB_ANDROID_APP_ID || plugin[1].androidAppId,
      iosAppId: process.env.EXPO_PUBLIC_ADMOB_IOS_APP_ID || plugin[1].iosAppId,
    },
  ];
}
