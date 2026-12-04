const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const vm = require('node:vm');
const ts = require('typescript');

function setup({ hydrated = false, lookupCompleted = true } = {}) {
  const effects = [];
  const calls = [];
  let hydrate, finishLookup, removed = false;
  const lookup = new Promise((resolve) => { finishLookup = resolve; });
  const purchaseStore = Object.assign(() => ({ adsRemoved: removed }), {
    getState: () => ({ adsRemoved: removed }),
    persist: {
      hasHydrated: () => hydrated,
      onFinishHydration: (callback) => { hydrate = callback; return () => {}; },
    },
  });
  const imports = {
    react: { useEffect: (effect) => effects.push(effect) },
    'expo-font': { useFonts: () => [false, null] },
    '@react-navigation/native-stack': { createNativeStackNavigator: () => ({}) },
    './state/purchaseStore': { usePurchaseStore: purchaseStore },
    './state/adStore': { useAdStore: () => ({ setAdsRemoved() {} }) },
    './ads/adManager': { adManager: {
      setAdsRemoved: (value) => { removed = value; calls.push(`ownership:${value}`); },
      initialize: async () => { if (!removed) calls.push('ads'); },
      destroy: () => calls.push('dispose'),
    } },
    './iap/iapManager': { iapManager: {
      initialize: () => { calls.push('lookup'); return lookup; },
      entitlementLookupCompleted: () => lookupCompleted,
      disconnect: async () => {},
    } },
  };
  const exports = {};
  vm.runInNewContext(ts.transpileModule(readFileSync('src/App.tsx', 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText, { exports, require: (name) => imports[name] ?? {}, console });
  exports.default();
  const cleanup = effects[1]();
  return {
    calls, cleanup,
    hydrate: () => { hydrated = true; hydrate(); },
    finishLookup: (owned = false) => { removed = owned; finishLookup(); },
  };
}
const flush = () => new Promise(setImmediate);

test('ads wait for saved ownership and successful store recovery', async () => {
  const state = setup();
  assert.deepEqual(state.calls, []);
  state.hydrate();
  await flush();
  assert.deepEqual(state.calls, ['ownership:false', 'lookup']);
  state.finishLookup();
  await flush();
  assert.equal(state.calls.at(-1), 'ads');
  state.cleanup();
});

test('paid ownership, failed lookup or disposal prevents ad requests', async () => {
  for (const reason of ['owned', 'lookup-failed', 'disposed']) {
    const state = setup({ hydrated: true, lookupCompleted: reason !== 'lookup-failed' });
    if (reason === 'disposed') state.cleanup();
    state.finishLookup(reason === 'owned');
    await flush();
    assert(!state.calls.includes('ads'), reason);
    if (reason !== 'disposed') state.cleanup();
  }
});
