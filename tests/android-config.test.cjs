const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');
const ts = require('typescript');
function units(env = {}, dev = false) {
  const exports = {};
  vm.runInNewContext(
    ts.transpileModule(readFileSync('src/ads/constants.ts', 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS },
    }).outputText,
    {
      exports,
      require: () => ({ Platform: { OS: 'android', select: (values) => values.default } }),
      __DEV__: dev,
      process: { env },
    },
  );
  return exports.AD_UNIT_IDS;
}
const production = {
  EXPO_PUBLIC_ADMOB_ANDROID_APP_ID: 'ca-app-pub-1234567890123456~1234567890',
  EXPO_PUBLIC_ADMOB_ANDROID_INTERSTITIAL_ID: 'ca-app-pub-1234567890123456/1234567890',
  EXPO_PUBLIC_ADMOB_ANDROID_REWARDED_ID: 'ca-app-pub-1234567890123456/2345678901',
};
test('Android release refuses malformed or sample app and ad IDs', () => {
  for (const env of [
    { ...production, EXPO_PUBLIC_ADMOB_ANDROID_APP_ID: 'ca-app-pub-3940256099942544~3347511713' },
    { ...production, EXPO_PUBLIC_ADMOB_ANDROID_APP_ID: 'invalid' },
  ]) {
    assert.equal(units(env).interstitial, undefined);
    assert.equal(units(env).rewarded, undefined);
  }
  assert.equal(
    units({
      ...production,
      EXPO_PUBLIC_ADMOB_ANDROID_INTERSTITIAL_ID: 'ca-app-pub-3940256099942544/1033173712',
    }).interstitial,
    undefined,
  );
  assert.equal(
    units({
      ...production,
      EXPO_PUBLIC_ADMOB_ANDROID_REWARDED_ID: 'ca-app-pub-3940256099942544/5224354917',
    }).rewarded,
    undefined,
  );
});
test('Android production IDs drop in through config and debug uses platform sample units', () => {
  assert.equal(units().interstitial, 'ca-app-pub-4529248472834919/4525468594');
  assert.equal(units().rewarded, 'ca-app-pub-4529248472834919/8408873284');
  assert.equal(
    units(production).interstitial,
    production.EXPO_PUBLIC_ADMOB_ANDROID_INTERSTITIAL_ID,
  );
  assert.equal(units(production).rewarded, production.EXPO_PUBLIC_ADMOB_ANDROID_REWARDED_ID);
  assert.equal(units(production, true).interstitial, 'ca-app-pub-3940256099942544/1033173712');
  assert.equal(units(production, true).rewarded, 'ca-app-pub-3940256099942544/5224354917');
});
test('Android Firebase config is optional and iOS plugin remains configured', () => {
  const source = readFileSync('app.config.js', 'utf8');
  for (const present of [true, false]) {
    const module = { exports: {} };
    vm.runInNewContext(source, {
      module,
      __dirname: path.resolve(__dirname, '..'),
      process: { env: {} },
      require: (name) => {
        if (name === 'node:fs') return { existsSync: () => present };
        return name === './app.json' ? require('../app.json') : require(name);
      },
    });
    assert.equal(Boolean(module.exports.android.googleServicesFile), present);
    assert.ok(module.exports.plugins.includes('./plugins/withOptionalFirebase'));
  }
});
