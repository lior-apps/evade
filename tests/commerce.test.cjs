const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');
const ts = require('typescript');
function setup(initial = new Map()) {
  const saved = new Map(initial);
  let fail = false,
    active = 0,
    maxActive = 0;
  const storage = {
    getItem: async (key) => saved.get(key) ?? null,
    setItem: async (key, value) => {
      active++;
      maxActive = Math.max(maxActive, active);
      await new Promise(setImmediate);
      active--;
      if (fail) {
        fail = false;
        throw new Error('disk full');
      }
      saved.set(key, value);
    },
    removeItem: async (key) => saved.delete(key),
  };
  const cache = new Map();
  function load(file) {
    file = path.resolve(file);
    if (cache.has(file)) return cache.get(file);
    const exports = {};
    cache.set(file, exports);
    vm.runInNewContext(
      ts.transpileModule(readFileSync(file, 'utf8'), {
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2015 },
      }).outputText,
      {
        exports,
        console,
        Promise,
        require(name) {
          if (name === '@react-native-async-storage/async-storage') return { default: storage };
          if (name === '../analytics') return { trackShardsChanged() {} };
          if (name.startsWith('.')) return load(path.resolve(path.dirname(file), name + '.ts'));
          return require(name);
        },
      },
    );
    return exports;
  }
  const module = load('src/state/commerceStore.ts');
  return {
    ...module,
    saved,
    fail: () => {
      fail = true;
    },
    maxActive: () => maxActive,
  };
}
test('migrates existing earned shards and cosmetics into one durable snapshot', async () => {
  const s = setup(
    new Map([
      ['evade-shards', JSON.stringify({ state: { balance: 57, totalEarned: 80, totalSpent: 23 } })],
      [
        'evade-cosmetics',
        JSON.stringify({
          state: { ownedColors: ['green', 'cyan'], equipped: { playerColor: 'cyan' } },
        }),
      ],
    ]),
  );
  await s.waitForCommerce();
  assert.equal(s.useCommerceStore.getState().balance, 57);
  assert.equal(s.useCommerceStore.getState().isOwned('playerColor', 'cyan'), true);
  const persisted = JSON.parse(s.saved.get('evade-commerce')).state;
  assert.equal(persisted.balance, 57);
  assert.ok(persisted.owned.playerColor.includes('cyan'));
});
test('duplicate concurrent grants and earned shards persist once with serialized writes', async () => {
  const s = setup();
  await s.waitForCommerce();
  const state = s.useCommerceStore.getState();
  const grant = { id: 'grant-1', shards: 100, delivered: false };
  const first = state.applyPurchaseGrant(grant);
  state.addShards(7, 'score');
  await Promise.all([first, state.applyPurchaseGrant(grant)]);
  await s.flushCommerce();
  const persisted = JSON.parse(s.saved.get('evade-commerce')).state;
  assert.equal(persisted.balance, 107);
  assert.deepEqual(persisted.processedGrants, ['grant-1']);
  assert.equal(s.maxActive(), 1);
});
test('failed durable grant can retry without double credit; delivered server grants never recredit a reset wallet', async () => {
  const s = setup();
  await s.waitForCommerce();
  s.fail();
  const grant = { id: 'grant-1', shards: 100, delivered: false };
  await assert.rejects(s.useCommerceStore.getState().applyPurchaseGrant(grant), /disk full/);
  await s.useCommerceStore.getState().applyPurchaseGrant(grant);
  const restored = setup(s.saved);
  await restored.waitForCommerce();
  await restored.useCommerceStore.getState().applyPurchaseGrant(grant);
  assert.equal(restored.useCommerceStore.getState().balance, 100);
  const fresh = setup();
  await fresh.waitForCommerce();
  await fresh.useCommerceStore.getState().applyPurchaseGrant({ ...grant, delivered: true });
  assert.equal(fresh.useCommerceStore.getState().balance, 0);
});
test('cosmetic debit, ownership and equipment commit in the same snapshot', async () => {
  const s = setup();
  await s.waitForCommerce();
  s.useCommerceStore.getState().addShards(500, 'score');
  // A real catalog item, with price resolved inside the store rather than accepted from callers.
  const catalogPath = path.resolve('src/cosmetics/constants.ts');
  const exports = {};
  vm.runInNewContext(
    ts.transpileModule(readFileSync(catalogPath, 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS },
    }).outputText,
    { exports },
  );
  const cosmetic = exports
    .getCosmeticItems('playerColor')
    .find((value) => value.price > 0 && value.price < 500);
  assert.ok(cosmetic);
  assert.equal(s.useCommerceStore.getState().buyCosmetic(cosmetic.category, cosmetic.id), true);
  await s.flushCommerce();
  const data = JSON.parse(s.saved.get('evade-commerce')).state;
  assert.equal(data.balance, 500 - cosmetic.price);
  assert.ok(data.owned.playerColor.includes(cosmetic.id));
  assert.equal(data.equipped.playerColor, cosmetic.id);
  assert.equal(s.useCommerceStore.getState().buyCosmetic(cosmetic.category, cosmetic.id), false);
  assert.equal(s.useCommerceStore.getState().reset, undefined);
});
