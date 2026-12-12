const { withAppDelegate } = require('expo/config-plugins');
const launchFlags = `    // Maestro passes bare keys; XCTest uses dashed UserDefaults arguments.
    let arguments = ProcessInfo.processInfo.arguments
    var overrides: [String: String] = [:]
    for (key, value) in zip(arguments, arguments.dropFirst()) {
      let flag = key.hasPrefix("-") ? String(key.dropFirst()) : key
      if flag == "uitest" || flag == "account_fixture" || flag.hasPrefix("rc.") {
        overrides[flag] = value
      }
    }
    UserDefaults.standard.register(defaults: overrides)
`;
module.exports = function withIosLaunchFlags(config) {
  return withAppDelegate(config, (next) => {
    const marker = '    let delegate = ReactNativeDelegate()';
    if (!next.modResults.contents.includes('let arguments = ProcessInfo.processInfo.arguments')) {
      if (!next.modResults.contents.includes(marker)) throw new Error('Missing Expo startup');
      next.modResults.contents = next.modResults.contents.replace(marker, launchFlags + marker);
    }
    return next;
  });
};
