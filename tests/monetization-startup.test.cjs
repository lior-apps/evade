const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const vm = require('node:vm');
const ts = require('typescript');

function setup({ hydrated = false, lookupCompleted = true, trackingExplained = true } = {}) {
  const state = { hydrated, lookupCompleted, trackingExplained };
  state.effects = [];
  state.calls = [];
  state.hydrate = undefined;
  state.finishLookup = undefined;
  state.removed = false;
  state.lookup = new Promise((resolve) => {
    state.finishLookup = resolve;
  });
  state.purchaseStore = Object.assign(() => ({ adsRemoved: state.removed }), {
    getState: () => ({ adsRemoved: state.removed }),
    persist: {
      hasHydrated: () => state.hydrated,
      onFinishHydration: (callback) => {
        state.hydrate = callback;
        return () => {};
      },
    },
  });
  state.imports = createStartupImports(state);
  state.imports['./utils/diagnostics'] = { warn() {} };
  state.exports = {};
  vm.runInNewContext(
    ts.transpileModule(readFileSync('src/App.tsx', 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
    }).outputText,
    { exports: state.exports, require: (name) => state.imports[name] ?? {}, console },
  );
  state.exports.default();
  state.cleanup = state.effects[3]();
  return {
    calls: state.calls,
    cleanup: state.cleanup,
    hydrate: () => {
      state.hydrated = true;
      state.hydrate();
    },
    finishLookup: (owned = false) => {
      state.removed = owned;
      state.finishLookup();
    },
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

function createStartupImports(state) {
  return {
    react: {
      useState: () => [false],
      useLayoutEffect() {},
      useEffect: (effect) => state.effects.push(effect),
      useRef: (current) => ({ current }),
    },
    '@react-navigation/native': {
      createNavigationContainerRef: () => ({}),
      DarkTheme: { colors: {} },
    },
    './const/colors': { palettes: { dark: {} }, resolveScheme: () => 'dark' },
    'expo-splash-screen': { preventAutoHideAsync: async () => {} },
    'react-native': { useColorScheme: () => 'dark' },
    './state/settingsStore': {
      useSettingsStore: Object.assign(() => ({}), {
        getState: () => ({ trackingExplained: state.trackingExplained }),
      }),
    },
    'expo-font': { useFonts: () => [false, null] },
    '@react-navigation/native-stack': { createNativeStackNavigator: () => ({}) },
    './state/purchaseStore': { usePurchaseStore: state.purchaseStore },
    './state/adStore': { useAdStore: () => ({ setAdsRemoved() {} }) },
    './ads/adManager': {
      adManager: {
        setAdsRemoved: (value) => {
          state.removed = value;
          state.calls.push(`ownership:${value}`);
        },
        initialize: async () => {
          if (!state.removed) state.calls.push('ads');
        },
        destroy: () => state.calls.push('dispose'),
      },
    },
    './iap/iapManager': {
      iapManager: {
        initialize: () => {
          state.calls.push('lookup');
          return state.lookup;
        },
        entitlementLookupCompleted: () => state.lookupCompleted,
        disconnect: async () => {},
      },
    },
  };
}

test('a deferred tracking decision keeps ads off after startup', async () => {
  const state = setup({ hydrated: true, trackingExplained: false });
  state.finishLookup();
  await flush();
  assert(!state.calls.includes('ads'));
  state.cleanup();
});
