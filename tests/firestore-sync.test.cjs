const assert = require('node:assert/strict');
const { test } = require('node:test');
const { setup } = require('./fixtures/sync.cjs');
const entry = (id, updated_at, payload) => ({ id, updated_at, payload, deleted: false });
test('Firestore uses only the Evade subtree and converges local and account transactions', async () => {
  const s = setup([entry('tx:remote', 0, '{"amount":20}')]);
  await s.store.waitForCommerce();
  s.store.useCommerceStore.getState().addShards(7, 'score');
  const errors = [],
    sync = s.startSync('uid-a', (e) => errors.push(e));
  await s.pump();
  assert.equal(s.calls[0], 'users/uid-a/evade/state/records');
  assert.equal(s.store.useCommerceStore.getState().balance, 27);
  assert.equal(errors.at(-1), null);
  await sync.stop();
});
test('Firestore transaction retains a remote update arriving after the initial read', async () => {
  const s = setup();
  await s.store.waitForCommerce();
  s.store.useCommerceStore
    .getState()
    .mergeRecords([
      { id: 'setting:musicEnabled', updated_at_ms: 1, payload: 'false', deleted: false },
    ]);
  s.changeBeforeWrite(() =>
    s.cloud.set(
      encodeURIComponent('setting:musicEnabled'),
      entry('setting:musicEnabled', 5, 'true'),
    ),
  );
  const sync = s.startSync('uid-a', () => {});
  await s.pump();
  assert.equal(s.cloud.get(encodeURIComponent('setting:musicEnabled')).updated_at, 5);
  await sync.stop();
});
test('offline read preserves device progress and retry uploads it', async () => {
  const s = setup();
  await s.store.waitForCommerce();
  s.store.useCommerceStore.getState().addShards(17, 'score');
  s.offline(true);
  const errors = [],
    sync = s.startSync('uid-a', (e) => errors.push(e));
  await s.pump();
  assert.equal(s.store.useCommerceStore.getState().balance, 17);
  assert.ok(errors.at(-1));
  s.offline(false);
  sync.retry();
  await s.pump();
  assert.ok(s.cloud.size);
  assert.equal(errors.at(-1), null);
  await sync.stop();
});
test('stopping sync waits for the pending read and never applies or uploads its late result', async () => {
  const s = setup([entry('tx:remote', 0, '{"amount":100}')]);
  await s.store.waitForCommerce();
  let release;
  s.delayRead(
    () =>
      new Promise((resolve) => {
        release = resolve;
      }),
  );
  const sync = s.startSync('uid-a', () => {});
  await s.pump();
  const stopped = sync.stop();
  release();
  await stopped;
  assert.equal(s.store.useCommerceStore.getState().balance, 0);
  assert.ok(!s.calls.includes('write-record'));
});
test('account deletion removes every known Evade record in batches', async () => {
  const s = setup(Array.from({ length: 801 }, (_, i) => entry(String(i), 1, '{}')));
  await s.deleteRemoteData('uid-a');
  assert.equal(s.cloud.size, 0);
  assert.equal(s.calls.filter((c) => c === 'delete-batch').length, 4);
});

test('account deletion ignores unreadable remote ledger contents and keeps local progress', async () => {
  const s = setup([entry('tx:corrupt', 0, 'not-json')]);
  await s.store.waitForCommerce();
  s.store.useCommerceStore.getState().addShards(23, 'score');
  await s.deleteRemoteData('uid-a');
  assert.equal(s.cloud.size, 0);
  assert.equal(s.store.useCommerceStore.getState().balance, 23);
});
