const { adapter } = require('./fixtures/adapter.cjs');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const vm = require('node:vm');
const ts = require('typescript');

test('fan-out isolates init, synchronous and asynchronous provider failures and preserves order', async () => {
  const exports = {};
  vm.runInNewContext(
    ts.transpileModule(readFileSync('src/analytics/provider.ts', 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS },
    }).outputText,
    { exports, require: () => ({ warn() {} }) },
  );
  const calls = [];
  const fanout = exports.createFanout([
    {
      name: 'init fails',
      init() {
        throw Error('unavailable');
      },
      track() {
        assert.fail();
      },
    },
    {
      name: 'throws',
      init() {},
      track() {
        throw Error('sync');
      },
    },
    {
      name: 'rejects',
      init() {},
      track() {
        return Promise.reject(Error('async'));
      },
    },
    {
      name: 'works',
      async init() {
        calls.push('init');
      },
      track(event) {
        calls.push(event);
      },
    },
  ]);
  await Promise.all([fanout('track', 'first', {}), fanout('track', 'second', {})]);
  assert.deepEqual(calls, ['init', 'first', 'second']);
});

test('native analytics stays idle when Firebase configuration is absent', async () => {
  const exports = {};
  const loaded = [];
  vm.runInNewContext(
    ts.transpileModule(readFileSync('src/analytics/firebase.ts', 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS },
    }).outputText,
    {
      exports,
      console,
      require: (name) => {
        if (name === '../utils/diagnostics') return { warn() {} };
        loaded.push(name);
        if (name === '../utils/environment') return { isWeb: false, isExpoGo: false };
        if (name === './config') return { analyticsConfig: { enabled: true } };
        if (name === '../firebase/web' || name === '@lior-apps/app-kit/analytics-web') return {};
        if (name === '@lior-apps/app-kit/analytics-react-native') {
          return adapter('analytics-react-native', (id) => {
            loaded.push(id);
            return { getApps: () => [] };
          });
        }
        throw new Error(`Unexpected native SDK import: ${name}`);
      },
    },
  );
  await exports.firebaseProvider.init();
  await exports.firebaseProvider.track('task_complete', { task: 'run' });
  assert.ok(loaded.includes('@react-native-firebase/app'));
  assert.equal(loaded.includes('@react-native-firebase/analytics'), false);
});
