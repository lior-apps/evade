const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const vm = require('node:vm');
const ts = require('typescript');

const diamondCopy = {
  'diamonds.watchAd': 'Watch ad · +10',
  'diamonds.balanceLabel': 'Diamonds',
  'diamonds.hint': 'Hint',
  'diamonds.dismiss': 'Dismiss diamonds sheet',
  'diamonds.getMore': 'Get diamonds',
  'diamonds.title': 'Diamonds',
  'diamonds.close': 'Close diamonds',
  'diamonds.dailyLimit': 'Daily ad limit reached.',
  'diamonds.helpTopic': 'Diamonds',
  'diamonds.helpIos': 'ios',
  'diamonds.helpAndroid': 'android',
  'common.close': 'Close',
};

const storeCopy = {
  'store.loading': 'Loading prices.',
  'store.loadFailed': 'Could not load prices. Check your connection and try again.',
  'common.retry': 'Retry',
};

function i18n(map) {
  return { useTranslation: () => ({ t: (key) => map[key] ?? key }) };
}

function sheetImports(platform, events, adReady) {
  let stateIndex = 0;
  return {
    'react/jsx-runtime': {
      jsx: (type, props) => ({ type, props }),
      jsxs: (type, props) => ({ type, props }),
      Fragment: 'Fragment',
    },
    react: {
      useState: (value) => [++stateIndex === 3 ? adReady : value, () => {}],
      useRef: (value) => ({ current: value }),
      useEffect() {},
    },
    'react-native': {
      Modal: 'Modal',
      Pressable: 'Pressable',
      ScrollView: 'ScrollView',
      Text: 'Text',
      View: 'View',
      Platform: { OS: platform },
      StyleSheet: { create: (styles) => styles },
      InteractionManager: { runAfterInteractions: (callback) => callback() },
      Alert: { alert() {} },
    },
    'react-i18next': i18n(diamondCopy),
    'react-native-safe-area-context': { useSafeAreaInsets: () => ({ bottom: 0 }) },
    '../a11y/reduceMotion': { announce() {} },
    '../ads/adManager': {
      adManager: {
        isRewardedReady: () => true,
        showRewarded: async () => {
          events.push('ad');
          return true;
        },
      },
    },
    '../analytics': { trackDiamondSheetOpened() {} },
    '../const/colors': { themed: (make) => () => make({}), useColors: () => ({}) },
    '../iap/constants': { SHARD_PACKS: [] },
    '../iap/iapManager': { useStoreProducts() {}, iapManager: { canPurchaseShards: () => false } },
    '../state/shardStore': {
      useShardStore: Object.assign(
        () => ({ balance: 0, canWatchRewardedAd: () => true, recordRewardedAd() {} }),
        { getState: () => ({ balance: 0 }) },
      ),
    },
    './PriceRecovery': { PriceRecovery: 'PriceRecovery' },
    './GlassButton': { GlassButton: 'GlassButton' },
    './HelpButton': { HelpButton: 'HelpButton' },
  };
}

function sheet(platform, adReady = true) {
  const events = [];
  const exports = {};
  const source = ts.transpileModule(readFileSync('src/ui/ShardBalance.tsx', 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  vm.runInNewContext(source, {
    exports,
    require: (name) => sheetImports(platform, events, adReady)[name],
  });
  const root = exports.ShardBalance();
  return {
    events,
    modal: find((item) => item.type === 'Modal', root).props,
    watch: find((item) => item.props?.title === 'Watch ad · +10', root)?.props,
  };
}

function find(predicate, current) {
  if (!current || typeof current !== 'object') return;
  if (typeof current.type === 'function') return find(predicate, current.type(current.props));
  if (predicate(current)) return current;
  for (const child of [current.props?.children].flat(Infinity)) {
    const result = find(predicate, child);
    if (result) return result;
  }
}

test('iOS rewarded presentation waits for Modal dismissal and ordinary dismissal never starts an ad', async () => {
  const s = sheet('ios');
  s.modal.onDismiss();
  assert.deepEqual(s.events, []);
  s.watch.onPress();
  assert.deepEqual(s.events, []);
  s.modal.onDismiss();
  assert.deepEqual(s.events, ['ad']);
  s.modal.onDismiss();
  assert.deepEqual(s.events, ['ad']);
});

test('Android rewarded presentation uses its post-interaction path only once', () => {
  const s = sheet('android');
  s.watch.onPress();
  assert.deepEqual(s.events, ['ad']);
  s.modal.onDismiss();
  assert.deepEqual(s.events, ['ad']);
});

test('rewarded action is hidden until an ad is ready', () => {
  assert.equal(sheet('ios', false).watch, undefined);
});

test('store errors and the eight-second timeout both surface Retry', async () => {
  const harness = priceRecoveryHarness();
  assert.match(harness.render(), /Loading/);
  harness.timeout();
  const retry = harness.render()[1];
  assert.equal(retry.title, 'Retry');
  retry.onPress();
  assert.match(harness.render(), /Loading/);
  await new Promise(setImmediate);
  assert.equal(harness.render()[1].title, 'Retry');
  assert.equal(harness.calls, 2);
});

function priceRecoveryHarness() {
  let timeout;
  let finished = -1;
  let attempt = 0;
  let calls = 0;
  const jsx = (_type, props) => props;
  const imports = {
    'react/jsx-runtime': { jsx, jsxs: jsx },
    react: {
      useState: (value) =>
        value === 0
          ? [
              attempt,
              (next) => {
                attempt = next;
              },
            ]
          : [
              finished,
              (next) => {
                finished = next;
              },
            ],
      useEffect: (effect) => {
        if (calls === attempt) effect();
      },
    },
    'react-native': { Text: 'Text' },
    'react-i18next': i18n(storeCopy),
    '../const/colors': { themed: (make) => () => make({}), useColors: () => ({}) },
    './GlassButton': { GlassButton: 'GlassButton' },
    '../iap/iapManager': {
      iapManager: {
        initialize: () =>
          ++calls === 1 ? new Promise(() => {}) : Promise.reject(new Error('offline')),
      },
    },
  };
  const exports = {};
  const source = ts.transpileModule(readFileSync('src/ui/PriceRecovery.tsx', 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  vm.runInNewContext(source, {
    exports,
    require: (name) => imports[name],
    setTimeout(callback, delay) {
      assert.equal(delay, 8000);
      timeout = callback;
    },
  });
  return {
    get calls() {
      return calls;
    },
    timeout: () => timeout(),
    render: () => exports.PriceRecovery().children,
  };
}
