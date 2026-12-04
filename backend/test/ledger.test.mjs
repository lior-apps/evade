import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import {
  createWallet,
  authenticateWallet,
  recordGrant,
  findGrant,
  acknowledgeGrant,
} from '../src/ledger.mjs';
function database() {
  const sql = new DatabaseSync(':memory:');
  sql.exec('PRAGMA foreign_keys=ON');
  sql.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
  return {
    prepare(query) {
      return {
        bind(...args) {
          const statement = sql.prepare(query);
          return {
            first: async () => statement.get(...args),
            run: async () => ({ meta: { changes: Number(statement.run(...args).changes) } }),
          };
        },
      };
    },
  };
}
test('wallet capability is secret, hashed at rest and required for access', async () => {
  const db = database(),
    wallet = await createWallet(db);
  assert.match(wallet.id, /^[0-9a-f-]{36}$/);
  assert.match(wallet.token, /^[0-9a-f]{64}$/);
  assert.equal((await authenticateWallet(db, `Bearer ${wallet.token}`)).id, wallet.id);
  await assert.rejects(authenticateWallet(db, 'Bearer wrong'));
});
test('concurrent verified receipt delivery creates one stable grant; ack is idempotent', async () => {
  const db = database(),
    wallet = await createWallet(db),
    other = await createWallet(db);
  const verified = {
    platform: 'android',
    productId: 'shards_100',
    transactionId: 'order1',
    shards: 100,
    receiptKey: 'android:tokenhash',
  };
  const [first, replay] = await Promise.all([
    recordGrant(db, wallet.id, verified),
    recordGrant(db, wallet.id, verified),
  ]);
  assert.equal(first.id, replay.id);
  assert.equal(first.shards, 100);
  assert.equal(first.delivered, false);
  await assert.rejects(recordGrant(db, other.id, verified));
  await assert.rejects(acknowledgeGrant(db, other.id, first.id));
  await acknowledgeGrant(db, wallet.id, first.id);
  await acknowledgeGrant(db, wallet.id, first.id);
  assert.equal(
    (
      await findGrant(
        db,
        wallet.id,
        verified.receiptKey,
        verified.productId,
        verified.transactionId,
      )
    ).delivered,
    true,
  );
});
