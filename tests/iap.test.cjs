const { adapter } = require('./fixtures/adapter.cjs');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const vm = require('node:vm');
const ts = require('typescript');
const { setup: commerce } = require('./fixtures/commerce.cjs');
const catalogExports = {};
vm.runInNewContext(
  ts.transpileModule(readFileSync('src/iap/catalog.ts', 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText,
  { exports: catalogExports },
);
const catalog = catalogExports.PRODUCT_CATALOG;
const transaction = (id = 'tx-1', productIdentifier = catalog.SHARDS_100.productId) => ({
  transactionIdentifier: id,
  productIdentifier,
});
function setup({
  transactions = [],
  owned = false,
  saved,
  noProducts = false,
  failRestore = false,
  platform = 'ios',
  cancelPurchase = false,
} = {}) {
  const store = commerce(saved);
  const info = {
    entitlements: {
      active: owned ? { remove_ads: { productIdentifier: catalog.REMOVE_ADS.productId } } : {},
    },
    nonSubscriptionTransactions: transactions,
  };
  const state = {
    info,
    owned: false,
    configure: [],
    events: [],
    packages: [],
    store,
    anonymous: true,
    identities: [],
  };
  const packages = Object.values(catalog).map((item) => ({
    identifier: item.packageId,
    product: { identifier: item.productId, priceString: '$1.00' },
  }));
  const sdk = createSDK(state, info, packages, noProducts, failRestore, cancelPurchase);
  const imports = createImports(state, store, sdk, platform);
  const exports = {};
  vm.runInNewContext(
    ts.transpileModule(readFileSync('src/iap/iapManager.ts', 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS },
    }).outputText,
    {
      exports,
      require: (name) => (name === '../utils/diagnostics' ? { warn() {} } : imports[name]),
      console,
    },
  );
  return { ...state, manager: exports.iapManager, state };
}
function createImports(state, store, sdk, platform) {
  return {
    'react-native': { Platform: { OS: platform } },
    '@lior-apps/app-kit/react-native': adapter('react-native', (id) => {
      assert.equal(id, 'react-native-purchases');
      return { default: sdk };
    }),
    zustand: require('zustand'),
    '../analytics/storeTransaction': {
      logStoreTransaction: (product, id) =>
        state.events.push(['store_transaction', { product, id }]),
    },
    '../analytics': {
      trackIapInitiated: (event) => state.events.push(['initiated', event]),
      trackIapCompleted: (event) => state.events.push(['completed', event]),
      trackIapFailed: (event) => state.events.push(['failed', event]),
    },
    '../state/commerceStore': store,
    '../state/purchaseStore': {
      usePurchaseStore: {
        getState: () => ({
          setAdsRemoved: (value) => {
            state.owned = value;
          },
        }),
      },
    },
    '../utils/environment': { isWeb: false, isExpoGo: false },
    '../i18n': {
      default: {
        t: (key, opts = {}) =>
          ({
            'iap.restoreRequiresApp': 'Restore purchases requires the iOS or Android app.',
            'iap.adsRestored': 'Remove ads restored.',
            'iap.diamondsCredited': `${opts.count} diamonds credited.`,
            'iap.noneFound': 'No purchases found.',
            'iap.restoreFailed':
              'Could not restore purchases. Check your connection and store account, then try again.',
          })[key] ?? key,
      },
    },
    './catalog': { PRODUCT_CATALOG: catalog },
    './constants': {
      IAP_PRODUCTS: { REMOVE_ADS: catalog.REMOVE_ADS.productId },
      SHARD_PACKS: Object.values(catalog).filter((pack) => pack.shards > 0),
    },
    './keys': { REVENUECAT_KEYS: { rcIosKey: 'appl_public', rcAndroidKey: 'goog_public' } },
  };
}
const flush = () => new Promise(setImmediate);
test('configures once with the platform key and anonymous identity', async () => {
  for (const platform of ['ios', 'android']) {
    const s = setup({ platform });
    await Promise.all([s.manager.initialize(), s.manager.initialize()]);
    assert.equal(s.configure.length, 1);
    assert.equal(s.configure[0].apiKey, platform === 'ios' ? 'appl_public' : 'goog_public');
    assert.equal(s.configure[0].appUserID, undefined);
  }
});
test('same transaction seen twice grants once; first seen on next launch is granted', async () => {
  const s = setup({ transactions: [transaction()] });
  await s.manager.initialize();
  s.state.listener(s.info);
  s.state.listener(s.info);
  await flush();
  await s.store.flushCommerce();
  assert.equal(s.store.useCommerceStore.getState().balance, 100);
  const next = setup({
    saved: s.store.saved,
    transactions: [transaction(), transaction('interrupted-payment')],
  });
  await next.manager.initialize();
  assert.equal(next.store.useCommerceStore.getState().balance, 200);
  assert.deepEqual(JSON.parse(next.store.saved.get('evade-commerce')).state.processedGrants, [
    'interrupted-payment',
    'tx-1',
  ]);
});
test('purchase by package reconciles listener and result exactly once and logs the actual grant', async () => {
  const s = setup();
  await s.manager.initialize();
  assert.equal(await s.manager.purchaseShards(catalog.SHARDS_500.productId), true);
  assert.equal(s.store.useCommerceStore.getState().balance, 500);
  assert.deepEqual(s.packages, ['shards_500']);
  assert.equal(s.events.filter(([name]) => name === 'completed').length, 1);
  assert.equal(s.events.find(([name]) => name === 'completed')[1].shards_granted, 500);
  assert.equal(s.events[0][0], 'initiated');
  assert.equal(s.events.filter(([name]) => name === 'store_transaction').length, 1);
  assert.deepEqual(s.events.find(([name]) => name === 'store_transaction')[1], {
    product: catalog.SHARDS_500.productId,
    id: 'paid',
  });
});
test('entitlements update on launch, purchase, listener revocation and Restore', async () => {
  const s = setup({ owned: true });
  await s.manager.initialize();
  assert.equal(s.state.owned, true);
  s.state.info.entitlements.active = {};
  s.state.listener(s.state.info);
  await flush();
  assert.equal(s.state.owned, false);
  assert.equal(await s.manager.purchaseRemoveAds(), true);
  assert.equal(s.state.owned, true);
  assert.match(await s.manager.restorePurchases(), /Remove ads restored/);
});
test('unknown packages and transactions are ignored; absent products cannot start checkout', async () => {
  const s = setup({ noProducts: true, transactions: [transaction('foreign', 'foreign')] });
  await s.manager.initialize();
  assert.equal(s.manager.isAvailable(), false);
  assert.equal(s.manager.canPurchaseShards(), false);
  assert.equal(await s.manager.purchaseRemoveAds(), false);
  assert.equal(await s.manager.purchaseShards('foreign'), false);
  assert.equal(s.store.useCommerceStore.getState().balance, 0);
});
test('Restore reports no entitlement or connection failure clearly', async () => {
  assert.match(await setup().manager.restorePurchases(), /No purchases found/);
  assert.match(await setup({ failRestore: true }).manager.restorePurchases(), /Could not restore/);
});

test('RevenueCat follows Firebase uid and repeated logout keeps the anonymous identity', async () => {
  const s = setup();
  await s.manager.initialize();
  await s.manager.logIn('firebase-uid');
  await s.manager.logOut();
  await s.manager.logOut();
  assert.deepEqual(s.state.identities, ['in:firebase-uid', 'out']);
  assert.equal(s.state.anonymous, true);
});

test('canceling Apple payment leaves balances and ownership unchanged', async () => {
  const s = setup({ cancelPurchase: true });
  assert.equal(await s.manager.purchaseShards(catalog.SHARDS_100.productId), null);
  assert.equal(await s.manager.purchaseRemoveAds(), null);
  assert.equal(s.store.useCommerceStore.getState().balance, 0);
  assert.equal(s.state.owned, false);
  assert.equal(s.events.filter(([name]) => name === 'completed').length, 0);
});

function createSDK(state, info, packages, noProducts, failRestore, cancelPurchase) {
  return {
    configure: (options) => state.configure.push(options),
    addCustomerInfoUpdateListener: (listener) => {
      state.listener = listener;
    },
    getCustomerInfo: async () => state.info,
    isAnonymous: async () => state.anonymous,
    logIn: async (uid) => {
      state.anonymous = false;
      state.identities.push(`in:${uid}`);
      return { customerInfo: state.info };
    },
    logOut: async () => {
      state.anonymous = true;
      state.identities.push('out');
      return state.info;
    },
    getOfferings: async () => {
      if (state.offline) throw new Error('offline');
      return {
        current: {
          availablePackages: noProducts
            ? []
            : [
                ...packages,
                { identifier: 'other', product: { identifier: 'other', priceString: '$5' } },
              ],
        },
      };
    },
    purchasePackage: async (pack) => {
      if (cancelPurchase) {
        const error = new Error('cancelled');
        error.userCancelled = true;
        throw error;
      }
      state.packages.push(pack.identifier);
      state.info = {
        ...info,
        nonSubscriptionTransactions: [transaction('paid', pack.product.identifier)],
      };
      if (pack.identifier === 'remove_ads') {
        state.info.entitlements.active.remove_ads = {
          productIdentifier: catalog.REMOVE_ADS.productId,
        };
      }
      state.listener(state.info);
      return {
        customerInfo: state.info,
        transaction: transaction('paid', pack.product.identifier),
      };
    },
    restorePurchases: async () => {
      if (failRestore) throw new Error('offline');
      return state.info;
    },
  };
}

test('a failed product fetch can retry without reconfiguring the SDK', async () => {
  const s = setup();
  s.state.offline = true;
  await s.manager.initialize();
  assert.equal(s.manager.isAvailable(), false);
  s.state.offline = false;
  await s.manager.initialize();
  assert.equal(s.manager.isAvailable(), true);
  assert.equal(s.configure.length, 1);
});

test('restore only reports new diamond credits', async () => {
  const s = setup();
  await s.manager.initialize();
  s.info.nonSubscriptionTransactions.push(transaction());
  assert.equal(await s.manager.restorePurchases(), '100 diamonds credited.');
  assert.equal(await s.manager.restorePurchases(), 'No purchases found.');
});

test('the catalog and StoreKit config hold only the products App Store Connect sells', () => {
  const products = Object.values(catalog);
  assert.deepEqual(products.map((product) => product.productId).sort(), [
    'com.liorpolak.evade.diamonds100',
    'com.liorpolak.evade.diamonds1500',
    'com.liorpolak.evade.diamonds500',
    'com.liorpolak.evade.removeads',
  ]);
  assert.ok(products.every((product) => !product.productId.includes('.pro.')));
  assert.doesNotMatch(readFileSync('src/iap/constants.ts', 'utf8'), /YEARLY|MONTHLY/);
  const storeKit = JSON.parse(readFileSync('tests/ios/Evade.storekit', 'utf8'));
  assert.deepEqual(storeKit.subscriptionGroups, []);
  assert.deepEqual(
    storeKit.products.map((product) => product.productID).sort(),
    products.map((product) => product.productId).sort(),
  );
});
