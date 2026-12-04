import { importPKCS8, SignJWT } from 'jose';
import { Buffer } from 'node:buffer';
import { appleRoots } from './apple-roots.mjs';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const SCOPE = 'https://www.googleapis.com/auth/androidpublisher';
let cachedToken;

async function accessToken(account) {
  const now = Math.floor(Date.now() / 1000);
  if (
    cachedToken?.email === account.client_email &&
    cachedToken.privateKey === account.private_key &&
    cachedToken.expires > now + 60
  )
    return cachedToken.token;
  const key = await importPKCS8(account.private_key, 'RS256');
  const assertion = await new SignJWT({ scope: SCOPE })
    .setProtectedHeader({ alg: 'RS256', typ: 'JWT' })
    .setIssuer(account.client_email)
    .setAudience(TOKEN_URL)
    .setIssuedAt(now)
    .setExpirationTime(now + 3600)
    .sign(key);
  const response = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }).toString(),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error('OAuth unavailable');
  const result = await response.json();
  if (
    typeof result.access_token !== 'string' ||
    !result.access_token ||
    !Number.isFinite(result.expires_in) ||
    result.expires_in <= 0
  )
    throw new Error('Invalid OAuth response');
  cachedToken = {
    email: account.client_email,
    privateKey: account.private_key,
    token: result.access_token,
    expires: now + Math.min(result.expires_in, 3600),
  };
  return cachedToken.token;
}

const nonempty = (value) => typeof value === 'string' && value.trim().length > 0;
function googleAccount(env) {
  try {
    const account = JSON.parse(env.GOOGLE_PLAY_SERVICE_ACCOUNT_JSON);
    return account?.type === 'service_account' &&
      nonempty(account.client_email) &&
      account.client_email.endsWith('.iam.gserviceaccount.com') &&
      nonempty(account.private_key)
      ? account
      : null;
  } catch {
    return null;
  }
}
export function providerConfigured(env, platform) {
  if (!env || typeof env !== 'object') return false;
  if (platform === 'android') return !!(nonempty(env.ANDROID_PACKAGE) && googleAccount(env));
  if (platform !== 'ios') return false;
  const environment = env.APPLE_ENVIRONMENT ?? 'Production';
  if (!['Sandbox', 'Production'].includes(environment)) return false;
  const appIdValid =
    /^\d+$/.test(String(env.APPLE_APP_ID)) &&
    Number.isSafeInteger(Number(env.APPLE_APP_ID)) &&
    Number(env.APPLE_APP_ID) > 0;
  return (
    [
      env.APPLE_IAP_PRIVATE_KEY,
      env.APPLE_IAP_KEY_ID,
      env.APPLE_IAP_ISSUER_ID,
      env.APPLE_BUNDLE_ID,
    ].every(nonempty) &&
    (environment === 'Sandbox'
      ? env.APPLE_APP_ID == null || env.APPLE_APP_ID === '' || appIdValid
      : appIdValid)
  );
}
export async function verifyProvider(input, env, walletId = null) {
  if (
    !input ||
    !['ios', 'android'].includes(input.platform) ||
    !['productId', 'transactionId', 'purchaseToken'].every((key) => nonempty(input[key])) ||
    input.productId.length > 256 ||
    input.transactionId.length > 256 ||
    input.purchaseToken.length > 16384
  )
    return null;
  if (!providerConfigured(env, input.platform)) throw new Error('Provider unavailable');
  const hasWallet = nonempty(walletId);
  if (
    !hasWallet &&
    (walletId != null ||
      input.platform !== 'android' ||
      input.productId !== env.REMOVE_ADS_PRODUCT_ID)
  )
    return null;
  if (input.platform === 'ios') {
    if (!/^\d+$/.test(input.transactionId)) return null;
    // jsrsasign initializes randomness; Workers require its SDK import inside a request.
    const { APIException, AppStoreServerAPIClient, Environment, SignedDataVerifier, Type } =
      await import('@apple/app-store-server-library');
    const environment =
      env.APPLE_ENVIRONMENT === 'Sandbox' ? Environment.SANDBOX : Environment.PRODUCTION;
    const client = new AppStoreServerAPIClient(
      env.APPLE_IAP_PRIVATE_KEY,
      env.APPLE_IAP_KEY_ID,
      env.APPLE_IAP_ISSUER_ID,
      env.APPLE_BUNDLE_ID,
      environment,
    );
    let response;
    try {
      response = await client.getTransactionInfo(input.transactionId);
    } catch (error) {
      if (error instanceof APIException && error.httpStatusCode === 404) return null;
      throw error;
    }
    if (!nonempty(response?.signedTransactionInfo)) return null;
    const verifier = new SignedDataVerifier(
      appleRoots.map((root) => Buffer.from(root, 'base64')),
      true,
      environment,
      env.APPLE_BUNDLE_ID,
      env.APPLE_APP_ID ? Number(env.APPLE_APP_ID) : undefined,
    );
    const purchase = await verifier.verifyAndDecodeTransaction(response.signedTransactionInfo);
    if (
      !purchase ||
      purchase.transactionId !== input.transactionId ||
      purchase.productId !== input.productId ||
      purchase.bundleId !== env.APPLE_BUNDLE_ID ||
      purchase.environment !== environment ||
      purchase.revocationDate != null ||
      purchase.revocationReason != null ||
      purchase.type !== Type.CONSUMABLE ||
      !nonempty(purchase.appAccountToken) ||
      purchase.appAccountToken.toLowerCase() !== walletId.toLowerCase() ||
      !Number.isSafeInteger(purchase.quantity) ||
      purchase.quantity < 1
    )
      return null;
    return { quantity: purchase.quantity };
  }
  const account = googleAccount(env);
  const token = await accessToken(account);
  const response = await fetch(
    `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${encodeURIComponent(env.ANDROID_PACKAGE)}/purchases/products/${encodeURIComponent(input.productId)}/tokens/${encodeURIComponent(input.purchaseToken)}`,
    { headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(10_000) },
  );
  if (!response.ok) {
    cachedToken = undefined;
    if (response.status === 404) return null;
    throw new Error('Provider unavailable');
  }
  const purchase = await response.json();
  if (!purchase || typeof purchase !== 'object') return null;
  const quantity = purchase.quantity === undefined ? 1 : purchase.quantity;
  if (
    purchase.purchaseState !== 0 ||
    purchase.consumptionState !== 0 ||
    purchase.orderId !== input.transactionId ||
    (purchase.productId !== undefined && purchase.productId !== input.productId) ||
    (purchase.purchaseToken !== undefined && purchase.purchaseToken !== input.purchaseToken) ||
    (hasWallet && purchase.obfuscatedExternalAccountId !== walletId) ||
    !Number.isSafeInteger(quantity) ||
    quantity < 1 ||
    (purchase.refundableQuantity !== undefined && purchase.refundableQuantity !== quantity)
  )
    return null;
  return { quantity };
}
