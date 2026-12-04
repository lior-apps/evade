import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { exportPKCS8, generateKeyPair } from 'jose';
import worker from '../src/worker.mjs';
function database() {
  const sql = new DatabaseSync(':memory:');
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
const request = (path, value, token) =>
  new Request(`https://evade.test${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(value),
  });
test('unconfigured consumables cannot mint a wallet or accept a charge', async () => {
  const env = { PURCHASES_DB: database(), ANDROID_PACKAGE: 'com.liorpolak.evade' };
  const health = await (await worker.fetch(new Request('https://evade.test/health'), env)).json();
  assert.deepEqual(health.consumables, { android: false, ios: false });
  assert.equal((await worker.fetch(request('/wallet', { platform: 'android' }), env)).status, 503);
});
test('verified consumable grant, durable ack and consumed-token replay are idempotent and wallet bound', async () => {
  const { privateKey } = await generateKeyPair('RS256', { extractable: true });
  const env = {
    PURCHASES_DB: database(),
    ANDROID_PACKAGE: 'com.liorpolak.evade',
    GOOGLE_PLAY_SERVICE_ACCOUNT_JSON: JSON.stringify({
      type: 'service_account',
      client_email: 'consumable@evade.iam.gserviceaccount.com',
      private_key: await exportPKCS8(privateKey),
    }),
  };
  const wallet = await (
    await worker.fetch(request('/wallet', { platform: 'android' }), env)
  ).json();
  const other = await (await worker.fetch(request('/wallet', { platform: 'android' }), env)).json();
  let lookups = 0;
  const original = globalThis.fetch;
  globalThis.fetch = async (url) => {
    if (url === 'https://oauth2.googleapis.com/token')
      return Response.json({ access_token: 'test', expires_in: 3600 });
    lookups++;
    return Response.json({
      purchaseState: 0,
      consumptionState: 0,
      orderId: 'order-1',
      quantity: 2,
      obfuscatedExternalAccountId: wallet.id,
    });
  };
  const input = {
    platform: 'android',
    productId: 'shards_100',
    transactionId: 'order-1',
    purchaseToken: 'test-consumable-token',
  };
  try {
    const responses = await Promise.all(
      [1, 2].map(() => worker.fetch(request('/verify-purchase', input, wallet.token), env)),
    );
    const [a, b] = await Promise.all(responses.map((response) => response.json()));
    assert.equal(a.verified, true);
    assert.equal(a.grant.id, b.grant.id);
    assert.equal(a.grant.shards, 200);
    assert.equal(a.grant.delivered, false);
    assert.equal(
      (await worker.fetch(request('/verify-purchase', input, other.token), env)).status,
      403,
    );
    for (let n = 0; n < 2; n++)
      assert.equal(
        (await worker.fetch(request('/ack-purchase', { grantId: a.grant.id }, wallet.token), env))
          .status,
        200,
      );
    const before = lookups;
    globalThis.fetch = () => {
      throw new Error('Consumed token must use existing verified grant');
    };
    const retry = await (
      await worker.fetch(request('/verify-purchase', input, wallet.token), env)
    ).json();
    assert.equal(retry.grant.delivered, true);
    assert.equal(lookups, before);
    const raw = JSON.stringify(retry);
    assert.equal(raw.includes(input.purchaseToken), false);
    assert.equal(raw.includes(wallet.token), false);
  } finally {
    globalThis.fetch = original;
  }
});
