const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const vm = require('node:vm');
const ts = require('typescript');

function sheet(platform) {
  const events = [];
  const node = (type, props) => ({ type, props });
  const imports = {
    'react/jsx-runtime': { jsx: node, jsxs: node, Fragment: 'Fragment' },
    react: {
      useState: (value) => [value, () => {}],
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
    'react-native-safe-area-context': { useSafeAreaInsets: () => ({ bottom: 0 }) },
    '../ads/adManager': {
      adManager: {
        isRewardedReady: () => true,
        showRewarded: async () => {
          events.push('ad');
          return true;
        },
      },
    },
    '../const/colors': { COLORS: {} },
    '../iap/constants': { SHARD_PACKS: [] },
    '../iap/iapManager': { iapManager: { canPurchaseShards: () => false } },
    '../state/shardStore': {
      useShardStore: () => ({ balance: 0, canWatchRewardedAd: () => true, recordRewardedAd() {} }),
    },
    './GlassButton': { GlassButton: 'GlassButton' },
  };
  const exports = {};
  const source = ts.transpileModule(readFileSync('src/ui/ShardBalance.tsx', 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  vm.runInNewContext(source, { exports, require: (name) => imports[name] });
  const root = exports.ShardBalance();
  function find(predicate, current) {
    if (!current || typeof current !== 'object') return;
    if (predicate(current)) return current;
    for (const child of [current.props?.children].flat(Infinity)) {
      const result = find(predicate, child);
      if (result) return result;
    }
  }
  return {
    events,
    modal: find((item) => item.type === 'Modal', root).props,
    watch: find((item) => item.props?.title === 'Watch ad · +10', root).props,
  };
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
