const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const vm = require('node:vm');

function loadScenePlugin() {
  const callbacks = {};
  const module = { exports: {} };
  vm.runInNewContext(readFileSync('plugins/withIosSceneLifecycle.js', 'utf8'), {
    module,
    require: () => ({
      withAppDelegate(config, callback) {
        callbacks.delegate = callback;
        return config;
      },
      withInfoPlist(config, callback) {
        callbacks.plist = callback;
        return config;
      },
    }),
  });
  module.exports({});
  return callbacks;
}

test('scene adoption preserves Firebase startup, creates a scene window and is repeatable', () => {
  const callbacks = loadScenePlugin();
  const input = {
    modResults: {
      language: 'swift',
      contents: readFileSync('tests/fixtures/AppDelegate.swift', 'utf8'),
    },
  };
  const output = callbacks.delegate(input).modResults.contents;
  assert.ok(output.includes('FirebaseApp.configure()'));
  assert.ok(output.includes('\n#endif'));
  assert.equal(output.includes('didFinishLaunchingWithOptions#endif'), false);
  assert.ok(output.includes('UIWindow(windowScene: windowScene)'));
  const sceneURL =
    'launchOptions: connectionOptions.urlContexts.first.map { [UIApplication.LaunchOptionsKey.url: $0.url] })';
  assert.ok(output.includes(sceneURL));
  const previous = {
    modResults: { language: 'swift', contents: output.replace(sceneURL, 'launchOptions: nil)') },
  };
  assert.equal(callbacks.delegate(previous).modResults.contents, output);
  // Debug keeps classic startReactNative-before-super for expo-dev-launcher; Release uses SceneDelegate.
  assert.ok(output.includes('expo-dev-launcher: startReactNative before super'));
  assert.ok(output.includes('Dev client already started React Native'));
  // The Debug frame window must join the scene, or the dev build launches black.
  assert.match(
    output,
    /appDelegate\.window\?\.windowScene = windowScene\n\s*appDelegate\.window\?\.makeKeyAndVisible\(\)\n\s*window = appDelegate\.window/,
  );
  const unadopted = output.replace(
    / *\/\/ A frame-only window[^\n]*\n.*windowScene = windowScene\n.*makeKeyAndVisible\(\)\n/,
    '',
  );
  assert.equal(unadopted.includes('windowScene = windowScene\n      appDelegate'), false);
  assert.equal(
    callbacks.delegate({ modResults: { language: 'swift', contents: unadopted } }).modResults
      .contents,
    output,
  );
  assert.equal((output.match(/factory.startReactNative\(/g) ?? []).length, 2);
  assert.match(
    output.split('class SceneDelegate')[0],
    /#if DEBUG[\s\S]*factory\.startReactNative\(/,
  );
  assert.equal(callbacks.delegate(input).modResults.contents, output);
  const plist = callbacks.plist({ modResults: {} }).modResults;
  assert.equal(plist.UIApplicationSceneManifest.UIApplicationSupportsMultipleScenes, false);
});

test('re-patching a scene AppDelegate without Debug startup injects the dev-launcher order', () => {
  const callbacks = loadScenePlugin();
  const bareScene = readFileSync('tests/fixtures/AppDelegate.swift', 'utf8');
  const once = callbacks.delegate({
    modResults: { language: 'swift', contents: bareScene },
  }).modResults.contents;
  // Simulate an older scene patch that stripped AppDelegate startReactNative entirely.
  const legacy = once
    .replace(/#if DEBUG[\s\S]*?#endif\n/, '')
    .replace(/#if DEBUG\n[\s\S]*?return\n {4}\}\n#endif\n\n/, '');
  assert.equal(legacy.includes('expo-dev-launcher: startReactNative before super'), false);
  assert.equal(legacy.includes('Dev client already started React Native'), false);
  const repaired = callbacks.delegate({
    modResults: { language: 'swift', contents: legacy },
  }).modResults.contents;
  assert.ok(repaired.includes('expo-dev-launcher: startReactNative before super'));
  assert.ok(repaired.includes('Dev client already started React Native'));
  assert.equal((repaired.match(/factory.startReactNative\(/g) ?? []).length, 2);
});

test('repeated Expo prebuild keeps the dev identity exclusive to Debug', () => {
  const apply = vm.runInNewContext(
    `${readFileSync('plugins/withDevVariant.js', 'utf8')}\napplyDevBuildSettings`,
    { module: {}, require: () => ({}) },
  );
  const configs = {};
  for (const name of ['Debug', 'Release']) {
    configs[name] = { name, buildSettings: { PRODUCT_BUNDLE_IDENTIFIER: '"com.liorpolak.evade"' } };
  }
  apply(configs);
  apply(configs);
  assert.deepEqual(configs.Debug.buildSettings, {
    PRODUCT_BUNDLE_IDENTIFIER: 'com.liorpolak.evade.dev',
    ASSETCATALOG_COMPILER_APPICON_NAME: 'AppIcon-Dev',
    APP_DISPLAY_NAME: '"Evade (Dev)"',
  });
  assert.deepEqual(configs.Release.buildSettings, {
    PRODUCT_BUNDLE_IDENTIFIER: 'com.liorpolak.evade',
    ASSETCATALOG_COMPILER_APPICON_NAME: 'AppIcon',
    APP_DISPLAY_NAME: 'Evade',
  });
});
