const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const vm = require('node:vm');

test('app privacy manifest matches config and declares account-linked purchase history without tracking keys', () => {
  const manifest = JSON.parse(
    execFileSync('plutil', ['-convert', 'json', '-o', '-', 'privacy/PrivacyInfo.xcprivacy'], {
      encoding: 'utf8',
    }),
  );
  assert.equal('NSPrivacyTracking' in manifest, false);
  assert.equal('NSPrivacyTrackingDomains' in manifest, false);
  assert.deepEqual(
    manifest.NSPrivacyCollectedDataTypes,
    require('../app.json').expo.ios.privacyManifests.NSPrivacyCollectedDataTypes,
  );
  const purchase = manifest.NSPrivacyCollectedDataTypes.find(
    (item) => item.NSPrivacyCollectedDataType === 'NSPrivacyCollectedDataTypePurchaseHistory',
  );
  assert.equal(purchase.NSPrivacyCollectedDataTypeLinked, true);
  assert.equal(purchase.NSPrivacyCollectedDataTypeTracking, false);
  assert.deepEqual(purchase.NSPrivacyCollectedDataTypePurposes.sort(), [
    'NSPrivacyCollectedDataTypePurposeAnalytics',
    'NSPrivacyCollectedDataTypePurposeAppFunctionality',
  ]);
});
test('Expo finalization replaces its merged privacy manifest with the reviewed source', async () => {
  const module = { exports: {} };
  const copies = [];
  vm.runInNewContext(readFileSync('plugins/withAppPrivacyManifest.js', 'utf8'), {
    module,
    require: (name) => {
      if (name === 'node:fs/promises') return { copyFile: async (...args) => copies.push(args) };
      if (name === 'expo/config-plugins')
        return { withFinalizedMod: (_config, [, action]) => action };
      return require(name);
    },
  });
  const action = module.exports({});
  await action({ modRequest: { projectRoot: '/project', platformProjectRoot: '/project/ios' } });
  assert.deepEqual(copies[0], [
    '/project/privacy/PrivacyInfo.xcprivacy',
    '/project/ios/evade/PrivacyInfo.xcprivacy',
  ]);
});
