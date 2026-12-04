import { PRODUCT_CATALOG } from '../../src/iap/catalog.ts';
import {
  acknowledgeGrant,
  authenticateWallet,
  createWallet,
  findGrant,
  hash,
  recordGrant,
} from './ledger.mjs';
import { providerConfigured, verifyProvider } from './providers.mjs';

const reply = (body, status = 200) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
const unavailable = () => reply({ verified: false }, 503);
async function body(request) {
  const reader = request.body?.getReader();
  if (!reader) throw new Error('Invalid request');
  let bytes = 0,
    text = '';
  const decoder = new TextDecoder();
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    bytes += value.byteLength;
    if (bytes > 16384) {
      await reader.cancel();
      throw new Error('Invalid request');
    }
    text += decoder.decode(value, { stream: true });
  }
  const value = JSON.parse(text + decoder.decode());
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error('Invalid request');
  return value;
}
export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    if (path === '/health' && request.method === 'GET')
      return reply({
        ok: true,
        service: 'evade-purchases',
        verificationConfigured: providerConfigured(env, 'android'),
        consumables: {
          android: !!env.PURCHASES_DB && providerConfigured(env, 'android'),
          ios: !!env.PURCHASES_DB && providerConfigured(env, 'ios'),
        },
      });
    if (!['/verify-purchase', '/wallet', '/ack-purchase'].includes(path))
      return reply({ verified: false }, 404);
    if (request.method !== 'POST') return reply({ verified: false }, 405);
    if (Number(request.headers.get('content-length')) > 16384)
      return reply({ verified: false }, 413);
    let input;
    try {
      input = await body(request);
    } catch {
      return reply({ verified: false }, 400);
    }
    if (path === '/wallet') {
      if (!['ios', 'android'].includes(input.platform)) return reply({ verified: false }, 400);
      if (!env.PURCHASES_DB || !providerConfigured(env, input.platform)) return unavailable();
      try {
        return reply(await createWallet(env.PURCHASES_DB));
      } catch {
        return unavailable();
      }
    }
    if (path === '/ack-purchase') {
      if (!env.PURCHASES_DB) return unavailable();
      try {
        const wallet = await authenticateWallet(
          env.PURCHASES_DB,
          request.headers.get('authorization'),
        );
        if (typeof input.grantId !== 'string' || input.grantId.length > 256)
          return reply({ verified: false }, 400);
        return reply(await acknowledgeGrant(env.PURCHASES_DB, wallet.id, input.grantId));
      } catch {
        return reply({ verified: false }, 403);
      }
    }
    const product =
      ['ios', 'android'].includes(input.platform) &&
      Object.values(PRODUCT_CATALOG).find((product) => product[input.platform] === input.productId);
    if (
      !product ||
      typeof input.transactionId !== 'string' ||
      !input.transactionId ||
      input.transactionId.length > 256 ||
      typeof input.purchaseToken !== 'string' ||
      !input.purchaseToken ||
      input.purchaseToken.length > 16384
    )
      return reply({ verified: false }, 400);
    const consumable = product.shards > 0;
    let wallet, receiptKey;
    if (consumable) {
      if (!env.PURCHASES_DB) return unavailable();
      try {
        wallet = await authenticateWallet(env.PURCHASES_DB, request.headers.get('authorization'));
        receiptKey =
          input.platform === 'android'
            ? `android:${await hash(input.purchaseToken)}`
            : `ios:${env.APPLE_ENVIRONMENT === 'Sandbox' ? 'Sandbox' : 'Production'}:${input.transactionId}`;
        const grant = await findGrant(
          env.PURCHASES_DB,
          wallet.id,
          receiptKey,
          input.productId,
          input.transactionId,
        );
        if (grant)
          return reply({
            verified: true,
            productId: input.productId,
            transactionId: input.transactionId,
            grant,
          });
      } catch {
        return reply({ verified: false }, 403);
      }
    } else if (input.platform !== 'android' || input.productId !== env.REMOVE_ADS_PRODUCT_ID)
      return reply({ verified: false }, 400);
    if (!providerConfigured(env, input.platform)) return unavailable();
    try {
      const verified = await verifyProvider(input, env, wallet?.id);
      if (!verified || !Number.isSafeInteger(verified.quantity) || verified.quantity < 1)
        return reply({ verified: false });
      const result = {
        verified: true,
        productId: input.productId,
        transactionId: input.transactionId,
      };
      if (consumable) {
        const shards = product.shards * verified.quantity;
        if (!Number.isSafeInteger(shards)) return reply({ verified: false });
        result.grant = await recordGrant(env.PURCHASES_DB, wallet.id, {
          platform: input.platform,
          productId: input.productId,
          transactionId: input.transactionId,
          receiptKey,
          shards,
        });
      }
      return reply(result);
    } catch {
      return unavailable();
    }
  },
};
