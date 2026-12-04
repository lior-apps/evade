import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createHash, X509Certificate } from 'node:crypto';
import { exportPKCS8, generateKeyPair, jwtVerify } from 'jose';
import {
  APIException,
  AppStoreServerAPIClient,
  Environment,
  SignedDataVerifier,
  Type,
  VerificationException,
} from '@apple/app-store-server-library';
import { providerConfigured, verifyProvider } from '../src/providers.mjs';
import { appleRoots } from '../src/apple-roots.mjs';

const wallet = '12345678-abcd-4abc-8abc-123456789abc';
const android = {
  platform: 'android',
  productId: 'shards_100',
  transactionId: 'GPA.test-order',
  purchaseToken: 'store-token',
};
const ios = {
  platform: 'ios',
  productId: 'com.anonymous.evade.shards100',
  transactionId: '20000000000001',
  purchaseToken: 'untrusted-client-jws',
};
const appleEnv = {
  APPLE_ENVIRONMENT: 'Sandbox',
  APPLE_BUNDLE_ID: 'com.liorpolak.evade',
  APPLE_IAP_PRIVATE_KEY: 'test-key-never-used-by-stub',
  APPLE_IAP_KEY_ID: 'ABCDEFGHIJ',
  APPLE_IAP_ISSUER_ID: '12345678-1234-1234-1234-123456789abc',
};
let sequence = 0;
async function googleEnv() {
  const keys = await generateKeyPair('RS256', { extractable: true });
  const email = `provider-test-${sequence++}@evade.iam.gserviceaccount.com`;
  return {
    keys,
    email,
    env: {
      ANDROID_PACKAGE: 'com.liorpolak.evade',
      REMOVE_ADS_PRODUCT_ID: 'remove_ads',
      GOOGLE_PLAY_SERVICE_ACCOUNT_JSON: JSON.stringify({
        type: 'service_account',
        client_email: email,
        private_key: await exportPKCS8(keys.privateKey),
      }),
    },
  };
}
const googlePurchase = () => ({
  purchaseState: 0,
  consumptionState: 0,
  orderId: android.transactionId,
  productId: android.productId,
  purchaseToken: android.purchaseToken,
  quantity: 2,
  obfuscatedExternalAccountId: wallet,
});
const applePurchase = () => ({
  transactionId: ios.transactionId,
  productId: ios.productId,
  bundleId: appleEnv.APPLE_BUNDLE_ID,
  environment: Environment.SANDBOX,
  type: Type.CONSUMABLE,
  appAccountToken: wallet,
  quantity: 2,
});

async function withApple(
  {
    purchase = applePurchase(),
    response = { signedTransactionInfo: 'apple-server-jws' },
    apiError,
    realVerifier = false,
  } = {},
  action,
) {
  const api = AppStoreServerAPIClient.prototype.getTransactionInfo;
  const verify = SignedDataVerifier.prototype.verifyAndDecodeTransaction;
  AppStoreServerAPIClient.prototype.getTransactionInfo = async function (id) {
    assert.equal(id, ios.transactionId);
    assert.equal(this.bundleId, appleEnv.APPLE_BUNDLE_ID);
    assert.ok(
      [AppStoreServerAPIClient.SANDBOX_URL, AppStoreServerAPIClient.PRODUCTION_URL].includes(
        this.urlBase,
      ),
    );
    if (apiError) throw apiError;
    return response;
  };
  if (!realVerifier)
    SignedDataVerifier.prototype.verifyAndDecodeTransaction = async function (jws) {
      assert.equal(jws, 'apple-server-jws');
      assert.notEqual(jws, ios.purchaseToken);
      assert.equal(this.enableOnlineChecks, true);
      assert.equal(this.bundleId, appleEnv.APPLE_BUNDLE_ID);
      assert.equal(this.rootCertificates.length, 2);
      assert.ok([Environment.SANDBOX, Environment.PRODUCTION].includes(this.environment));
      if (this.environment === Environment.PRODUCTION) assert.equal(this.appAppleId, 123456789);
      return purchase;
    };
  try {
    await action();
  } finally {
    AppStoreServerAPIClient.prototype.getTransactionInfo = api;
    SignedDataVerifier.prototype.verifyAndDecodeTransaction = verify;
  }
}

test('configuration fails closed for missing credentials, unknown platforms/environments and invalid production app ids', () => {
  assert.equal(providerConfigured({}, 'android'), false);
  assert.equal(providerConfigured({}, 'ios'), false);
  assert.equal(providerConfigured(appleEnv, 'web'), false);
  assert.equal(providerConfigured(appleEnv, 'ios'), true);
  assert.equal(providerConfigured({ ...appleEnv, APPLE_ENVIRONMENT: 'Xcode' }, 'ios'), false);
  for (const id of [undefined, '', 'NaN', '1e3', '-1', '0', '9007199254740992']) {
    assert.equal(
      providerConfigured({ ...appleEnv, APPLE_ENVIRONMENT: 'Production', APPLE_APP_ID: id }, 'ios'),
      false,
    );
  }
  assert.equal(
    providerConfigured(
      { ...appleEnv, APPLE_ENVIRONMENT: 'Production', APPLE_APP_ID: '123456789' },
      'ios',
    ),
    true,
  );
  assert.equal(
    providerConfigured(
      { ANDROID_PACKAGE: 'com.liorpolak.evade', GOOGLE_PLAY_SERVICE_ACCOUNT_JSON: '{broken' },
      'android',
    ),
    false,
  );
});

test('pinned Apple roots are exact official G2/G3 certificates with valid self-signatures', () => {
  const hashes = [
    'c2b9b042dd57830e7d117dac55ac8ae19407d38e41d88f3215bc3a890444a050',
    '63343abfb89a6a03ebb57e9b3f5fa7be7c4f5c756f3017b3a8c488c3653e9179',
  ];
  appleRoots.forEach((root, i) => {
    const bytes = Buffer.from(root, 'base64');
    assert.equal(createHash('sha256').update(bytes).digest('hex'), hashes[i]);
    const cert = new X509Certificate(bytes);
    assert.equal(cert.verify(cert.publicKey), true);
    assert.ok(cert.subject.includes(`Apple Root CA - G${i + 2}`));
  });
});

test('Google OAuth assertion is real RS256 and lookup binds package/SKU/token/order/account/quantity', async () => {
  const { env, keys, email } = await googleEnv();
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
      return Response.json({ access_token: 'google-access-token', expires_in: 3600 });
    }
    assert.equal(
      url,
      'https://androidpublisher.googleapis.com/androidpublisher/v3/applications/com.liorpolak.evade/purchases/products/shards_100/tokens/store-token',
    );
    assert.equal(options.headers.Authorization, 'Bearer google-access-token');
    return Response.json(googlePurchase());
  };
  try {
    assert.deepEqual(await verifyProvider(android, env, wallet), { quantity: 2 });
  } finally {
    globalThis.fetch = original;
  }
});

test('Google rejects pending/cancelled/consumed/mismatched/refunded purchases and malformed quantities', async () => {
  const { env } = await googleEnv();
  const original = globalThis.fetch;
  let purchase;
  globalThis.fetch = async (url) =>
    url === 'https://oauth2.googleapis.com/token'
      ? Response.json({ access_token: 'google-access-token', expires_in: 3600 })
      : Response.json(purchase);
  try {
    for (const change of [
      { purchaseState: 1 },
      { purchaseState: 2 },
      { consumptionState: 1 },
      { orderId: 'GPA.other' },
      { productId: 'other_sku' },
      { productId: null },
      { productId: '' },
      { purchaseToken: 'other_token' },
      { purchaseToken: null },
      { purchaseToken: '' },
      { obfuscatedExternalAccountId: undefined },
      { obfuscatedExternalAccountId: 'another-wallet' },
      { quantity: 0 },
      { quantity: -1 },
      { quantity: 1.5 },
      { quantity: '2' },
      { quantity: null },
      { quantity: Number.MAX_SAFE_INTEGER + 1 },
      { refundableQuantity: 1 },
      { refundableQuantity: 0 },
    ]) {
      purchase = { ...googlePurchase(), ...change };
      assert.equal(await verifyProvider(android, env, wallet), null, JSON.stringify(change));
    }
    purchase = {
      ...googlePurchase(),
      quantity: undefined,
      productId: undefined,
      purchaseToken: undefined,
    };
    assert.deepEqual(await verifyProvider(android, env, wallet), { quantity: 1 });
  } finally {
    globalThis.fetch = original;
  }
});

test('consumables require a wallet before provider IO; Android remove_ads alone may omit it', async () => {
  const { env } = await googleEnv();
  const original = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async (url) => {
    calls++;
    return url === 'https://oauth2.googleapis.com/token'
      ? Response.json({ access_token: 'google-access-token', expires_in: 3600 })
      : Response.json({ purchaseState: 0, consumptionState: 0, orderId: android.transactionId });
  };
  try {
    assert.equal(await verifyProvider(android, env), null);
    assert.equal(calls, 0);
    assert.equal(await verifyProvider(ios, appleEnv), null);
    assert.equal(calls, 0);
    assert.deepEqual(await verifyProvider({ ...android, productId: 'remove_ads' }, env), {
      quantity: 1,
    });
  } finally {
    globalThis.fetch = original;
  }
});

test('Google provider outages/config failures throw; unknown transactions return null', async () => {
  const original = globalThis.fetch;
  try {
    await assert.rejects(verifyProvider(android, {}, wallet));
    for (const status of [404, 500]) {
      const { env } = await googleEnv();
      globalThis.fetch = async (url) =>
        url === 'https://oauth2.googleapis.com/token'
          ? Response.json({ access_token: 'google-access-token', expires_in: 3600 })
          : new Response('', { status });
      if (status === 404) assert.equal(await verifyProvider(android, env, wallet), null);
      else await assert.rejects(verifyProvider(android, env, wallet));
    }
    const { env } = await googleEnv();
    globalThis.fetch = async () => Response.json({ access_token: '', expires_in: -1 });
    await assert.rejects(verifyProvider(android, env, wallet));
  } finally {
    globalThis.fetch = original;
  }
});

test('Google cached OAuth credentials are not reused after private-key rotation', async () => {
  const { env } = await googleEnv();
  const original = globalThis.fetch;
  globalThis.fetch = async (url) =>
    url === 'https://oauth2.googleapis.com/token'
      ? Response.json({ access_token: 'google-access-token', expires_in: 3600 })
      : Response.json(googlePurchase());
  try {
    assert.deepEqual(await verifyProvider(android, env, wallet), { quantity: 2 });
    const account = JSON.parse(env.GOOGLE_PLAY_SERVICE_ACCOUNT_JSON);
    account.private_key = 'invalid-rotated-key';
    await assert.rejects(
      verifyProvider(
        android,
        { ...env, GOOGLE_PLAY_SERVICE_ACCOUNT_JSON: JSON.stringify(account) },
        wallet,
      ),
    );
  } finally {
    globalThis.fetch = original;
  }
});

test('Apple uses official SDK server response and online verifier with pinned roots before wallet/quantity grant', async () => {
  await withApple({}, async () => {
    assert.deepEqual(await verifyProvider(ios, appleEnv, wallet), { quantity: 2 });
  });
  const purchase = { ...applePurchase(), appAccountToken: wallet.toUpperCase() };
  await withApple({ purchase }, async () => {
    assert.deepEqual(await verifyProvider(ios, appleEnv, wallet), { quantity: 2 });
  });
});

test('Apple rejects wrong identity, account, type, environment, revoked and invalid-quantity transactions', async () => {
  for (const change of [
    { transactionId: '20000000000002' },
    { productId: 'other_sku' },
    { bundleId: 'com.other.app' },
    { appAccountToken: undefined },
    { appAccountToken: 'other-wallet' },
    { type: Type.NON_CONSUMABLE },
    { environment: Environment.PRODUCTION },
    { revocationDate: 0 },
    { revocationReason: 0 },
    { quantity: undefined },
    { quantity: null },
    { quantity: 0 },
    { quantity: -1 },
    { quantity: 1.5 },
    { quantity: '2' },
    { quantity: Number.MAX_SAFE_INTEGER + 1 },
  ]) {
    await withApple({ purchase: { ...applePurchase(), ...change } }, async () => {
      assert.equal(await verifyProvider(ios, appleEnv, wallet), null, JSON.stringify(change));
    });
  }
});

test('Apple production requires numeric app id and never permits Xcode/local verification mode', async () => {
  for (const environment of ['Xcode', 'LocalTesting', 'Unknown']) {
    await assert.rejects(
      verifyProvider(ios, { ...appleEnv, APPLE_ENVIRONMENT: environment }, wallet),
    );
  }
  await withApple(
    { purchase: { ...applePurchase(), environment: Environment.PRODUCTION } },
    async () => {
      assert.deepEqual(
        await verifyProvider(
          ios,
          { ...appleEnv, APPLE_ENVIRONMENT: 'Production', APPLE_APP_ID: '123456789' },
          wallet,
        ),
        { quantity: 2 },
      );
    },
  );
});

test('Apple API outage throws, not-found returns null and absent signed response cannot verify', async () => {
  await withApple({ apiError: new Error('Provider outage') }, async () => {
    await assert.rejects(verifyProvider(ios, appleEnv, wallet));
  });
  await withApple({ apiError: new APIException(404, 4040010) }, async () => {
    assert.equal(await verifyProvider(ios, appleEnv, wallet), null);
  });
  await withApple({ response: {} }, async () => {
    assert.equal(await verifyProvider(ios, appleEnv, wallet), null);
  });
});

test('real official Apple verifier rejects invalid and unsigned input; no runtime fake-verification path', async () => {
  for (const signedTransactionInfo of [
    'not-a-jws',
    `${Buffer.from(JSON.stringify({ alg: 'none' })).toString('base64url')}.${Buffer.from(JSON.stringify(applePurchase())).toString('base64url')}.`,
  ]) {
    await withApple({ response: { signedTransactionInfo }, realVerifier: true }, async () => {
      await assert.rejects(
        verifyProvider(ios, appleEnv, wallet),
        (error) => error instanceof VerificationException,
      );
    });
  }
});
