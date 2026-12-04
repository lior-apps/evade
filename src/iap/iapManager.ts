import type { ProductOrSubscription, Purchase } from 'expo-iap';
import { Platform } from 'react-native';
import { trackIapCompleted, trackIapFailed, trackIapInitiated } from '../analytics';
import {
  type PurchaseGrant,
  useCommerceStore,
  type Wallet,
  waitForCommerce,
} from '../state/commerceStore';
import { usePurchaseStore } from '../state/purchaseStore';
import { isExpoGo, isWeb } from '../utils/environment';
import { IAP_PRODUCTS, SHARD_PACKS } from './constants';

const verificationUrl = process.env.EXPO_PUBLIC_PURCHASE_VERIFY_URL;
const getIAP = (): typeof import('expo-iap') => require('expo-iap');
async function storeFetch(url: string, options?: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}
class IAPManager {
  private connection: Promise<void> | null = null;
  private products: ProductOrSubscription[] = [];
  private subscriptions: { remove(): void }[] = [];
  private pending: {
    productId: string;
    previousTransactions: Set<string>;
    complete: (success: boolean) => void;
  } | null = null;
  private seenTransactions = new Set<string>();
  private completing = new Map<string, Promise<boolean>>();
  private requesting = false;
  private entitlementChecked = false;
  private serverReady = false;
  private shardsReady = false;

  private nativeSupported(): boolean {
    return !isWeb && !isExpoGo && (Platform.OS === 'ios' || Platform.OS === 'android');
  }
  async initialize(): Promise<void> {
    if (!this.nativeSupported()) return;
    if (!this.connection) this.connection = this.connect();
    return this.connection;
  }
  private async checkServer(): Promise<void> {
    if (verificationUrl?.startsWith('https://')) {
      try {
        const response = await storeFetch(new URL('/health', verificationUrl).toString());
        const health = await response.json();
        this.serverReady = response.ok && health.verificationConfigured === true;
        this.shardsReady = response.ok && health.consumables?.[Platform.OS] === true;
      } catch {
        this.serverReady = false;
        this.shardsReady = false;
      }
    }
  }
  private async connect(): Promise<void> {
    try {
      const iap = getIAP();
      await waitForCommerce();
      await this.checkServer();
      this.subscriptions = [
        iap.purchaseUpdatedListener((purchase) => {
          const pending = this.pending;
          const canCompleteCheckout =
            pending?.productId === purchase.productId &&
            !pending.previousTransactions.has(purchase.id);
          void this.completePurchase(purchase).then((success) => {
            if (canCompleteCheckout) pending?.complete(success);
          });
        }),
        iap.purchaseErrorListener((error) => {
          trackIapFailed({ product_id: error.productId ?? '', error: error.message });
          if (!error.productId || error.productId === this.pending?.productId)
            this.pending?.complete(false);
        }),
      ];
      await iap.initConnection();
      const purchases = await iap.getAvailablePurchases();
      if (Platform.OS === 'ios') purchases.push(...(await iap.getPendingTransactionsIOS()));
      let entitlementChecked = true;
      for (const purchase of new Map(purchases.map((p) => [p.id, p])).values()) {
        const completed = await this.completePurchase(purchase);
        if (purchase.productId === IAP_PRODUCTS.REMOVE_ADS && !completed)
          entitlementChecked = false;
      }
      this.products =
        (await iap.fetchProducts({ skus: Object.values(IAP_PRODUCTS), type: 'in-app' })) ?? [];
      this.entitlementChecked = entitlementChecked;
    } catch {
      this.subscriptions.forEach((subscription) => subscription.remove());
      this.subscriptions = [];
      this.connection = null;
      this.serverReady = false;
      this.shardsReady = false;
      this.entitlementChecked = false;
      console.warn('Store initialization unavailable.');
    }
  }
  private completePurchase(purchase: Purchase): Promise<boolean> {
    if (typeof purchase.id === 'string' && purchase.id) this.seenTransactions.add(purchase.id);
    if (
      typeof purchase.id !== 'string' ||
      !purchase.id ||
      !Object.values(IAP_PRODUCTS).includes(purchase.productId) ||
      !['purchased', 'restored'].includes(purchase.purchaseState)
    )
      return Promise.resolve(false);
    const key = `${Platform.OS}:${purchase.id}`;
    const current = this.completing.get(key);
    if (current) return current;
    const result = this.deliverPurchase(purchase).finally(() => this.completing.delete(key));
    this.completing.set(key, result);
    return result;
  }
  private async backend(
    path: string,
    body: Record<string, unknown>,
    wallet?: Wallet,
  ): Promise<Record<string, unknown>> {
    if (!verificationUrl?.startsWith('https://'))
      throw new Error('Purchase verification unavailable');
    const response = await storeFetch(new URL(path, verificationUrl).toString(), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(wallet ? { Authorization: `Bearer ${wallet.token}` } : {}),
      },
      body: JSON.stringify(body),
    });
    if (!response.ok) throw new Error('Purchase verification unavailable');
    return response.json();
  }
  private async deliverPurchase(purchase: Purchase): Promise<boolean> {
    try {
      const iap = getIAP(),
        pack = SHARD_PACKS.find((pack) => pack.productId === purchase.productId);
      if (pack) {
        await waitForCommerce();
        const wallet = useCommerceStore.getState().wallet;
        if (!wallet || !purchase.purchaseToken) return false;
        const result = await this.backend(
          '/verify-purchase',
          {
            platform: Platform.OS,
            productId: purchase.productId,
            purchaseToken: purchase.purchaseToken,
            transactionId: purchase.id,
          },
          wallet,
        );
        if (
          result.verified !== true ||
          result.productId !== purchase.productId ||
          result.transactionId !== purchase.id
        )
          return false;
        const grant = result.grant as PurchaseGrant | undefined;
        const quantity = purchase.quantity ?? 1;
        if (
          !Number.isSafeInteger(quantity) ||
          quantity < 1 ||
          !grant ||
          grant.shards !== pack.shards * quantity
        )
          return false;
        await useCommerceStore.getState().applyPurchaseGrant(grant);
        const ack = await this.backend('/ack-purchase', { grantId: grant.id }, wallet);
        if (ack.delivered !== true) return false;
        await iap.finishTransaction({ purchase, isConsumable: true });
      } else {
        if (Platform.OS === 'ios') {
          const result = await iap.verifyPurchase({ apple: { sku: purchase.productId } });
          if (!('isValid' in result) || !result.isValid || !('latestTransaction' in result))
            return false;
          const verified = result.latestTransaction;
          if (
            !verified ||
            verified.id !== purchase.id ||
            verified.productId !== purchase.productId ||
            !['purchased', 'restored'].includes(verified.purchaseState) ||
            ('revocationDateIOS' in verified && verified.revocationDateIOS)
          )
            return false;
        } else {
          if (!purchase.purchaseToken) return false;
          const result = await this.backend('/verify-purchase', {
            platform: 'android',
            productId: purchase.productId,
            purchaseToken: purchase.purchaseToken,
            transactionId: purchase.id,
          });
          if (
            result.verified !== true ||
            result.productId !== purchase.productId ||
            result.transactionId !== purchase.id
          )
            return false;
        }
        usePurchaseStore.getState().setAdsRemoved(true);
        await iap.finishTransaction({ purchase, isConsumable: false });
      }
      return true;
    } catch {
      console.warn('Purchase verification or durable delivery unavailable.');
      return false;
    }
  }
  private async purchase(productId: string): Promise<boolean> {
    if (this.requesting) return false;
    this.requesting = true;
    try {
      if (!this.nativeSupported() || this.pending) return false;
      await this.initialize();
      await this.checkServer();
      const pack = SHARD_PACKS.find((pack) => pack.productId === productId);
      if (
        this.pending ||
        !this.products.some((product) => product.id === productId && product.displayPrice) ||
        (pack ? !this.canPurchaseShards(productId) : !this.isAvailable())
      )
        return false;
      let wallet: Wallet | null = null;
      if (pack) {
        try {
          wallet = useCommerceStore.getState().wallet;
          if (!wallet) {
            const result = await this.backend('/wallet', { platform: Platform.OS });
            if (
              typeof result.id !== 'string' ||
              !/^[0-9a-f-]{36}$/.test(result.id) ||
              typeof result.token !== 'string' ||
              !/^[0-9a-f]{64}$/.test(result.token)
            )
              return false;
            wallet = { id: result.id, token: result.token };
          }
          await useCommerceStore.getState().saveWallet(wallet);
        } catch {
          return false;
        }
      }
      if (this.pending) return false;
      trackIapInitiated({ product_id: productId, price: this.getProductPrice(productId) });
      return new Promise((resolve) => {
        const pending = {
          productId,
          previousTransactions: new Set(this.seenTransactions),
          complete: (success: boolean) => {
            if (this.pending !== pending) return;
            clearTimeout(timeout);
            this.pending = null;
            if (success)
              trackIapCompleted({ product_id: productId, price: this.getProductPrice(productId) });
            resolve(success);
          },
        };
        const timeout = setTimeout(() => pending.complete(false), 120000);
        this.pending = pending;
        getIAP()
          .requestPurchase({
            request:
              Platform.OS === 'ios'
                ? {
                    apple: {
                      sku: productId,
                      ...(wallet ? { appAccountToken: wallet.id, quantity: 1 } : {}),
                    },
                  }
                : {
                    google: {
                      skus: [productId],
                      ...(wallet ? { obfuscatedAccountIdAndroid: wallet.id } : {}),
                    },
                  },
            type: 'in-app',
          })
          .catch(() => pending.complete(false));
      });
    } finally {
      this.requesting = false;
    }
  }
  purchaseRemoveAds(): Promise<boolean> {
    return this.purchase(IAP_PRODUCTS.REMOVE_ADS);
  }
  purchaseShards(productId: string): Promise<boolean> {
    return SHARD_PACKS.some((pack) => pack.productId === productId)
      ? this.purchase(productId)
      : Promise.resolve(false);
  }
  async restorePurchases(): Promise<boolean> {
    if (!this.nativeSupported()) return false;
    await this.initialize();
    try {
      await getIAP().restorePurchases();
      let restored = false;
      for (const purchase of await getIAP().getAvailablePurchases()) {
        const completed = await this.completePurchase(purchase);
        if (completed && purchase.productId === IAP_PRODUCTS.REMOVE_ADS) restored = true;
      }
      return restored;
    } catch {
      return false;
    }
  }
  getRemoveAdsPrice(): string {
    return this.getProductPrice(IAP_PRODUCTS.REMOVE_ADS);
  }
  getProductPrice(productId: string): string {
    return this.products.find((product) => product.id === productId)?.displayPrice ?? '';
  }
  canPurchaseShards(productId?: string): boolean {
    return (
      this.nativeSupported() &&
      this.shardsReady &&
      !!verificationUrl?.startsWith('https://') &&
      (!productId || !!this.getProductPrice(productId))
    );
  }
  entitlementLookupCompleted(): boolean {
    return this.entitlementChecked;
  }
  isAvailable(): boolean {
    return this.nativeSupported() && (Platform.OS === 'ios' || this.serverReady);
  }
  async disconnect(): Promise<void> {
    this.pending?.complete(false);
    this.subscriptions.forEach((subscription) => subscription.remove());
    this.subscriptions = [];
    if (this.connection) {
      await this.connection;
      await getIAP().endConnection();
      this.connection = null;
    }
    this.serverReady = false;
    this.shardsReady = false;
    this.entitlementChecked = false;
  }
}
export const iapManager = new IAPManager();
