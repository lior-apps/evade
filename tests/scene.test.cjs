const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const vm = require('node:vm');

test('scene adoption preserves Firebase startup, creates a scene window and is repeatable', () => {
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
  assert.equal(output.split('class SceneDelegate')[0].includes('factory.startReactNative('), false);
  assert.equal((output.match(/factory.startReactNative\(/g) ?? []).length, 1);
  assert.equal(callbacks.delegate(input).modResults.contents, output);
  const plist = callbacks.plist({ modResults: {} }).modResults;
  assert.equal(plist.UIApplicationSceneManifest.UIApplicationSupportsMultipleScenes, false);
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
