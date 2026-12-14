const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const vm = require('node:vm');
const ts = require('typescript');

const copy = {
  'common.close': 'Close',
  'common.privacyPolicy': 'Privacy policy',
  'common.termsOfUse': 'Terms of use',
  'paywall.title': 'Remove ads',
  'paywall.noAds': 'No ads between runs',
  'paywall.oneTime': 'One-time purchase',
  'paywall.restores': 'Restores on a new install',
  'paywall.buy': 'Remove ads · {{price}}',
  'paywall.legal': 'Remove ads is a one-time purchase.',
  'paywall.helpTopic': 'Remove ads',
  'paywall.helpIos': 'On a new install, tap Restore purchases.',
  'paywall.helpAndroid': 'Sign in from Settings to keep progress across devices.',
  'paywall.notCompleted': 'Purchase not completed',
  'paywall.tryAgain': 'Try again.',
  'settings.restorePurchases': 'Restore purchases',
};

function translate(key, values) {
  const text = copy[key] ?? key;
  return text.replace(/{{(\w+)}}/g, (_match, name) => values?.[name] ?? '');
}

function createZustand() {
  return {
    create: (build) => {
      let store;
      const set = (patch) => {
        const next = typeof patch === 'function' ? patch(store) : patch;
        store = { ...store, ...next };
      };
      store = build(set);
      return Object.assign(() => store, { getState: () => store });
    },
  };
}

function createImports(state) {
  const jsx = (type, props) => ({ type, props });
  return {
    'react/jsx-runtime': { jsx, jsxs: jsx, Fragment: 'Fragment' },
    react: { useState: (initial) => [initial, () => {}], useEffect: () => {} },
    '@expo/vector-icons/Ionicons': { __esModule: true, default: 'Ionicons' },
    'react-native': {
      Alert: { alert() {} },
      Linking: { openURL: async () => true },
      Modal: 'Modal',
      Platform: { OS: 'ios' },
      Pressable: 'Pressable',
      ScrollView: 'ScrollView',
      Text: 'Text',
      View: 'View',
    },
    'react-native-safe-area-context': { SafeAreaView: 'SafeAreaView' },
    'react-i18next': { useTranslation: () => ({ t: translate }) },
    zustand: createZustand(),
    '../analytics': { trackPaywallView() {} },
    '../config/buildInfo': { BUILD_INFO: { privacyUrl: 'privacy', termsUrl: 'terms' } },
    '../config/flags': { getRemoteFlags: () => ({ paywall_variant: 'a' }) },
    '../config/sale': { saleBadge: () => state.badge },
    '../const/colors': {
      themed: (make) => () => make({}),
      useColors: () => ({ accent: 'accent', textPrimary: 'text' }),
    },
    '../iap/iapManager': {
      iapManager: {
        isAvailable: () => Boolean(state.price),
        getRemoveAdsPrice: () => state.price,
        purchaseRemoveAds: async () => {
          state.purchases.push('removeads');
          return true;
        },
        restorePurchases: async () => {
          state.restored += 1;
          return 'No purchases found.';
        },
      },
      useStoreProducts: () => {},
    },
    '../state/purchaseStore': {
      usePurchaseStore: (select) => select({ adsRemoved: state.adsRemoved }),
    },
    './GlassButton': { GlassButton: 'GlassButton' },
    './HelpButton': { HelpButton: 'HelpButton' },
    './PriceRecovery': { PriceRecovery: 'PriceRecovery' },
  };
}

function paywall(opts = {}) {
  const price = Object.hasOwn(opts, 'price') ? opts.price : '$2.99';
  const { badge, adsRemoved = false } = opts;
  const state = { price, badge, adsRemoved, purchases: [], restored: 0, tree: [], exports: null };
  const imports = createImports(state);
  const exports = {};
  const source = ts.transpileModule(readFileSync('src/ui/Paywall.tsx', 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  vm.runInNewContext(source, { exports, require: (name) => imports[name] });
  exports.usePaywall.getState().open('settings');
  state.tree = flatten(exports.Paywall());
  state.exports = exports;
  return state;
}

/** Depth-first render order; component elements are called so the screen is expanded. */
function flatten(node, out = []) {
  if (!node || typeof node !== 'object') return out;
  if (Array.isArray(node)) {
    for (const child of node) flatten(child, out);
    return out;
  }
  if (typeof node.type === 'function') return flatten(node.type(node.props), out);
  out.push(node);
  flatten(node.props?.children, out);
  return out;
}

const testIDs = (tree) =>
  tree.map((element) => element.props?.testID).filter((id) => typeof id === 'string');
const find = (tree, id) => tree.find((element) => element.props?.testID === id);

test('Remove Ads is the only option, in read order, priced from the store', () => {
  const screen = paywall();
  const ids = testIDs(screen.tree);
  const order = ids.filter((id) => id.startsWith('paywall.'));
  assert.deepEqual(order, [
    'paywall.title',
    'paywall.close',
    'paywall.benefit.noAds',
    'paywall.benefit.oneTime',
    'paywall.benefit.restores',
    'paywall.help.ads',
    'paywall.purchase',
    'paywall.restore',
    'paywall.legal',
    'paywall.privacy',
    'paywall.terms',
  ]);
  assert.equal(find(screen.tree, 'paywall.purchase').props.title, 'Remove ads · $2.99');
  assert.equal(
    screen.tree.some((element) => element.type === 'PriceRecovery'),
    false,
  );
});

test('the screen has no plan tiers, no more-options toggle and no subscription copy', () => {
  const ids = testIDs(paywall().tree);
  for (const id of ['plan.yearly', 'plan.monthly', 'paywall.more', 'paywall.buy']) {
    assert.ok(!ids.includes(id), `unexpected ${id}`);
  }
  const en = readFileSync('src/i18n/locales/en.ts', 'utf8');
  assert.doesNotMatch(
    en,
    /subscribe|perYear|perMonth|moreOptions|proRestored|renew automatically/i,
  );
});

test('a sale badge labels the Remove Ads action instead of a plan', () => {
  const ids = testIDs(paywall({ badge: 'Winter sale' }).tree);
  assert.ok(ids.indexOf('paywall.sale') > ids.indexOf('paywall.benefit.restores'));
  assert.ok(ids.indexOf('paywall.sale') < ids.indexOf('paywall.purchase'));
  assert.equal(
    find(paywall({ badge: 'Winter sale' }).tree, 'paywall.sale').props.children,
    'Winter sale',
  );
});

test('a missing store price falls back to the store retry instead of the action', () => {
  const screen = paywall({ price: undefined });
  const ids = testIDs(screen.tree);
  assert.ok(!ids.includes('paywall.purchase'));
  assert.ok(screen.tree.some((element) => element.type === 'PriceRecovery'));
  assert.ok(ids.includes('paywall.restore'));
});

test('the sheet shows only until Remove Ads is owned', () => {
  const visible = (owned) =>
    paywall({ adsRemoved: owned }).tree.find((element) => element.type === 'Modal').props.visible;
  assert.equal(visible(false), true);
  assert.equal(visible(true), false);
});

test('Restore purchases reports the store message', async () => {
  const screen = paywall();
  const restore = find(screen.tree, 'paywall.restore');
  assert.equal(restore.props.title, 'Restore purchases');
  restore.props.onPress();
  await new Promise(setImmediate);
  assert.equal(screen.restored, 1);
});
