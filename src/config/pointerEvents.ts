import { Platform } from 'react-native';

// shortcut: SDK 54 gates native hover, remove when React Native enables it by default.
if (Platform.OS !== 'web') {
  const flags: {
    default: {
      shouldEmitW3CPointerEvents: () => boolean;
      shouldPressibilityUseW3CPointerEventsForHover: () => boolean;
    };
  } = require('react-native/Libraries/ReactNative/ReactNativeFeatureFlags');
  flags.default.shouldEmitW3CPointerEvents = () => true;
  flags.default.shouldPressibilityUseW3CPointerEventsForHover = () => true;
}
