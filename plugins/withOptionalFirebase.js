// Keep iOS configuration independent when the optional Android config is absent.
const { withPlugins } = require('expo/config-plugins');
const path = require('node:path');
const root = path.dirname(require.resolve('@react-native-firebase/app/package.json'));
const android = require(path.join(root, 'plugin/build/android'));
const ios = require(path.join(root, 'plugin/build/ios'));
module.exports = (config) =>
  withPlugins(config, [
    ios.withFirebaseAppDelegate,
    ios.withIosGoogleServicesFile,
    ...(config.android?.googleServicesFile
      ? [
          android.withBuildscriptDependency,
          android.withApplyGoogleServicesPlugin,
          android.withCopyAndroidGoogleServices,
        ]
      : []),
  ]);
