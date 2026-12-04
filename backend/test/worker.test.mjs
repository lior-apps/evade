import assert from 'node:assert/strict';
import { test } from 'node:test';
import { exportPKCS8, generateKeyPair, jwtVerify } from 'jose';
import worker from '../src/worker.mjs';

const body = {
  platform: 'android',
  productId: 'remove_ads',
  purchaseToken: 'test-token',
  transactionId: 'GPA.test-order',
};
const request = (value = body) =>
  new Request('https://evade.test/verify-purchase', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(value),
  });
const baseEnv = { ANDROID_PACKAGE: 'com.liorpolak.evade', REMOVE_ADS_PRODUCT_ID: 'remove_ads' };
let counter = 0;
async function environment() {
  const keys = await generateKeyPair('RS256', { extractable: true });
  const email = `test-${counter++}@evade.iam.gserviceaccount.com`;
  return {
    keys,
    email,
    env: {
      ...baseEnv,
      GOOGLE_PLAY_SERVICE_ACCOUNT_JSON: JSON.stringify({
        type: 'service_account',
        client_email: email,
        private_key: await exportPKCS8(keys.privateKey),
      }),
    },
  };
}

test('unconfigured deployment fails closed and never echoes a purchase token', async () => {
  const result = await worker.fetch(request(), baseEnv);
  assert.equal(result.status, 503);
  assert.equal((await result.json()).verified, false);
});

test('rejects malformed and wrong-product requests before contacting Google', async () => {
  const original = globalThis.fetch;
  globalThis.fetch = () => {
    throw new Error('must not contact Google');
  };
  try {
    for (const value of [
      null,
      {},
      { ...body, productId: 'unknown_product' },
      { ...body, platform: 'ios' },
      { ...body, purchaseToken: '' },
    ]) {
      const result = await worker.fetch(request(value), baseEnv);
      assert.equal(result.status, 400);
      assert.equal((await result.json()).verified, false);
    }
  } finally {
    globalThis.fetch = original;
  }
});

test('verifies service-account assertion and binds provider purchase to Evade package, product and order', async () => {
  const { keys, email, env } = await environment();
  const original = globalThis.fetch;
  globalThis.fetch = async (url, options) => {
    if (url === 'https://oauth2.googleapis.com/token') {
      const form = new URLSearchParams(options.body);
      assert.equal(form.get('grant_type'), 'urn:ietf:params:oauth:grant-type:jwt-bearer');
      const { payload } = await jwtVerify(form.get('assertion'), keys.publicKey, {
        issuer: email,
        audience: url,
      });
      assert.equal(payload.scope, 'https://www.googleapis.com/auth/androidpublisher');
      return Response.json({ access_token: 'test-access-token', expires_in: 3600 });
    }
    assert.equal(
      url,
      'https://androidpublisher.googleapis.com/androidpublisher/v3/applications/com.liorpolak.evade/purchases/products/remove_ads/tokens/test-token',
    );
    assert.equal(options.headers.Authorization, 'Bearer test-access-token');
    return Response.json({
      purchaseState: 0,
      consumptionState: 0,
      productId: 'remove_ads',
      orderId: body.transactionId,
    });
  };
  try {
    const result = await worker.fetch(request(), env);
    assert.equal(result.status, 200);
    assert.deepEqual(await result.json(), {
      verified: true,
      productId: 'remove_ads',
      transactionId: body.transactionId,
    });
  } finally {
    globalThis.fetch = original;
  }
});

test('pending, cancelled, consumed and mismatched provider purchases cannot grant entitlement', async () => {
  const { env } = await environment();
  const original = globalThis.fetch;
  let purchase;
  globalThis.fetch = async (url) =>
    url === 'https://oauth2.googleapis.com/token'
      ? Response.json({ access_token: 'test-access-token', expires_in: 3600 })
      : Response.json(purchase);
  try {
    const valid = {
      purchaseState: 0,
      consumptionState: 0,
      productId: 'remove_ads',
      orderId: body.transactionId,
    };
    for (const changes of [
      { purchaseState: 1 },
      { purchaseState: 2 },
      { consumptionState: 1 },
      { productId: 'another' },
      { orderId: 'GPA.another' },
      { purchaseToken: 'another-token' },
    ]) {
      purchase = { ...valid, ...changes };
      const result = await worker.fetch(request(), env);
      assert.equal((await result.json()).verified, false);
    }
  } finally {
    globalThis.fetch = original;
  }
});

test('provider outages fail closed without returning secrets or upstream details', async () => {
  const { env } = await environment();
  const original = globalThis.fetch;
  globalThis.fetch = async () => new Response('secret upstream details', { status: 500 });
  try {
    const result = await worker.fetch(request(), env);
    assert.equal(result.status, 503);
    const text = await result.text();
    assert.equal(text.includes('secret'), false);
    assert.equal(text.includes('test-token'), false);
  } finally {
    globalThis.fetch = original;
  }
});
