const base = require('./app.json').expo;
const playGamesAppId = process.env.EXPO_PUBLIC_PLAY_GAMES_APP_ID;

module.exports = {
  ...base,
  plugins: [
    './plugins/withIosSceneLifecycle',
    ...base.plugins.map((plugin) => Array.isArray(plugin) && plugin[0] === 'react-native-google-mobile-ads'
      ? [plugin[0], {
        ...plugin[1],
        delayAppMeasurementInit: true,
        androidAppId: process.env.EXPO_PUBLIC_ADMOB_ANDROID_APP_ID || plugin[1].androidAppId,
        iosAppId: process.env.EXPO_PUBLIC_ADMOB_IOS_APP_ID || plugin[1].iosAppId,
      }] : plugin),
    ['@tubinex/expo-game-services', {
      ios: { enabled: true },
      android: { enabled: !!playGamesAppId, playGamesAppId },
    }],
  ],
};
