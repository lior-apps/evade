const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');
const ts = require('typescript');
const { setup } = require('./fixtures/commerce.cjs');
test('duplicate concurrent grants and earned shards persist once with serialized writes', async () => {
  const s = setup();
  await s.waitForCommerce();
  const state = s.useCommerceStore.getState();
  const grant = { id: 'grant-1', shards: 100 };
  const first = state.applyPurchaseGrant(grant);
  state.addShards(7, 'score');
  await Promise.all([first, state.applyPurchaseGrant(grant)]);
  await s.flushCommerce();
  const persisted = JSON.parse(s.saved.get('evade-commerce')).state;
  assert.equal(persisted.balance, 107);
  for (const record of persisted.records) {
    assert.equal(typeof record.updated_at, 'number');
    assert.equal('updated_at_ms' in record, false);
  }
  assert.deepEqual(persisted.processedGrants, ['grant-1']);
  assert.equal(s.maxActive(), 1);
});
test('failed durable grant retries without double credit across a restart', async () => {
  const s = setup();
  await s.waitForCommerce();
  s.fail();
  const grant = { id: 'grant-1', shards: 100 };
  await assert.rejects(s.useCommerceStore.getState().applyPurchaseGrant(grant), /disk full/);
  await s.useCommerceStore.getState().applyPurchaseGrant(grant);
  const restored = setup(s.saved);
  await restored.waitForCommerce();
  await restored.useCommerceStore.getState().applyPurchaseGrant(grant);
  assert.equal(restored.useCommerceStore.getState().balance, 100);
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

test('ledger merge preserves independent earns and spends and deduplicates purchase receipts', async () => {
  const a = setup(),
    b = setup();
  await Promise.all([a.waitForCommerce(), b.waitForCommerce()]);
  for (const s of [a, b])
    await s.useCommerceStore.getState().applyPurchaseGrant({ id: 'same-payment', shards: 100 });
  a.useCommerceStore.getState().addShards(7, 'score');
  b.useCommerceStore.getState().addShards(9, 'score');
  a.useCommerceStore.getState().mergeRecords(b.useCommerceStore.getState().records);
  a.useCommerceStore.getState().mergeRecords(b.useCommerceStore.getState().records);
  assert.equal(a.useCommerceStore.getState().balance, 116);
  await a.flushCommerce();
  const next = setup(a.saved);
  await next.waitForCommerce();
  await next.useCommerceStore.getState().applyPurchaseGrant({ id: 'same-payment', shards: 100 });
  assert.equal(next.useCommerceStore.getState().balance, 116);
});

test('newer cosmetic tombstone removes the unlock and resets equipment without changing shards', async () => {
  const s = setup();
  await s.waitForCommerce();
  s.useCommerceStore.getState().mergeRecords([
    { id: 'owned:playerColor:cyan', updated_at_ms: 100, deleted: false, payload: 'true' },
    { id: 'equipped:playerColor', updated_at_ms: 100, deleted: false, payload: '"cyan"' },
  ]);
  assert.equal(s.useCommerceStore.getState().isOwned('playerColor', 'cyan'), true);
  s.useCommerceStore
    .getState()
    .mergeRecords([
      { id: 'owned:playerColor:cyan', updated_at_ms: 200, deleted: true, payload: '' },
    ]);
  assert.equal(s.useCommerceStore.getState().isOwned('playerColor', 'cyan'), false);
  assert.equal(s.useCommerceStore.getState().equipped.playerColor, 'green');
  assert.equal(s.useCommerceStore.getState().balance, 0);
});

test('a new cosmetic purchase beats a known ownership tombstone with a future clock', async () => {
  const s = setup();
  await s.waitForCommerce();
  const state = s.useCommerceStore.getState();
  state.addShards(500, 'score');
  state.mergeRecords([
    { id: 'owned:playerColor:cyan', updated_at_ms: Date.now() + 60000, deleted: true, payload: '' },
  ]);
  assert.equal(state.buyCosmetic('playerColor', 'cyan'), true);
  const next = s.useCommerceStore.getState();
  next.mergeRecords(next.records);
  assert.equal(s.useCommerceStore.getState().isOwned('playerColor', 'cyan'), true);
  assert.equal(s.useCommerceStore.getState().balance, next.balance);
});
