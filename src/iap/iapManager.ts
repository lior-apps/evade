import { adsRemoved } from '@lior-apps/app-kit';
import { Purchases, type PurchaseUpdate } from '@lior-apps/app-kit/react-native';
import { Platform } from 'react-native';
import { create } from 'zustand';
import { trackIapCompleted, trackIapFailed, trackIapInitiated } from '../analytics';
import { logStoreTransaction } from '../analytics/storeTransaction';
import i18n from '../i18n';
import { useCommerceStore, waitForCommerce } from '../state/commerceStore';
import { type PlanTier, usePurchaseStore } from '../state/purchaseStore';
import { warn } from '../utils/diagnostics';
import { isExpoGo, isWeb } from '../utils/environment';
import { PLAN_PRODUCTS, type PlanKind, PRODUCT_CATALOG } from './catalog';
import { IAP_PRODUCTS, SHARD_PACKS } from './constants';
import { REVENUECAT_KEYS } from './keys';

type Offer = { productId: string; price: string; intro?: string };

export const useStoreProducts = create<{ revision: number }>(() => ({ revision: 0 }));

class IAPManager {
  private connection: Promise<void> | null = null;
  private packages: Record<string, Offer | undefined> = {};
  private readonly purchases = new Purchases({
    disabled: isWeb || isExpoGo || !['ios', 'android'].includes(Platform.OS),
    apiKey: Platform.OS === 'ios' ? REVENUECAT_KEYS.rcIosKey : REVENUECAT_KEYS.rcAndroidKey,
    catalog: Object.fromEntries(
      Object.values(PRODUCT_CATALOG).map((item) => [item.packageId, item.productId]),
    ),
    productIds: {
      Yearly: PRODUCT_CATALOG.YEARLY.productId,
      Monthly: PRODUCT_CATALOG.MONTHLY.productId,
      RemoveAds: PRODUCT_CATALOG.REMOVE_ADS.productId,
    },
    onChange: (update) => this.reconcile(update),
    onError: (error) => warn('Purchase delivery failed', error),
  });
  private entitlementChecked = false;
  private requesting = false;

  async initialize(): Promise<void> {
    if (!this.purchases.available) return;
    if (!this.connection) {
      this.connection = this.connect();
      return this.connection;
    }
    await this.connection;
    if (!Object.keys(this.packages).length) await this.loadPackages();
  }
  async logIn(uid: string): Promise<void> {
    await this.initialize();
    await this.purchases.identity(uid);
  }
  async logOut(): Promise<void> {
    await this.initialize();
    await this.purchases.identity(null);
  }
  private async connect(): Promise<void> {
    await this.purchases.configure();
    try {
      await this.purchases.customerInfo();
    } catch (error) {
      warn('RevenueCat customer info failed', error);
    }
    await this.loadPackages();
  }
  private async loadPackages(): Promise<void> {
    try {
      this.packages = await this.purchases.offerings();
    } catch (error) {
      warn('RevenueCat offerings failed', error);
    }
    useStoreProducts.setState((state) => ({ revision: state.revision + 1 }));
  }
  async reloadPrices(): Promise<void> {
    await this.initialize();
    await this.loadPackages();
  }
  private applyEntitlement(entitlement: PurchaseUpdate['entitlement']): void {
    const removed = adsRemoved(entitlement);
    const isPro = Boolean(entitlement.pro);
    usePurchaseStore.getState().setEntitlement({
      adsRemoved: removed,
      isPro,
      plan: planTier(entitlement),
    });
    this.entitlementChecked = true;
  }
  private async reconcile({ entitlement, transactions }: PurchaseUpdate): Promise<number> {
    await waitForCommerce();
    let credited = 0;
    this.applyEntitlement(entitlement);
    for (const transaction of transactions) {
      const pack = SHARD_PACKS.find((item) => item.productId === transaction.productId);
      if (!pack) continue;
      const credit = await useCommerceStore.getState().applyPurchaseGrant({
        id: transaction.id,
        shards: pack.shards,
      });
      if (credit > 0) {
        credited += credit;
        trackIapCompleted({ product_id: pack.productId, shards_granted: credit });
        logStoreTransaction(pack.productId, transaction.id);
      }
    }
    return credited;
  }
  private unlockOk(productId: string, entitlement: PurchaseUpdate['entitlement']): boolean {
    if (productId === IAP_PRODUCTS.REMOVE_ADS) return adsRemoved(entitlement);
    if (productId === IAP_PRODUCTS.YEARLY || productId === IAP_PRODUCTS.MONTHLY) {
      return Boolean(entitlement.pro);
    }
    return true;
  }
  private async purchase(productId: string): Promise<boolean | null> {
    await this.initialize();
    const item = Object.values(PRODUCT_CATALOG).find((entry) => entry.productId === productId);
    const price = this.getProductPrice(productId);
    if (!item || !price || this.requesting) return false;
    this.requesting = true;
    trackIapInitiated({ product_id: productId, price });
    try {
      const result = await this.purchases.buy(item.packageId);
      if (!result) return null;
      if (!this.unlockOk(productId, result.entitlement)) return false;
      if (item.shards === 0) {
        if (result.transactionId) logStoreTransaction(productId, result.transactionId);
        trackIapCompleted({ product_id: productId, price, shards_granted: 0 });
      }
      return true;
    } catch (error) {
      trackIapFailed({
        product_id: productId,
        error: error instanceof Error ? error.message : String(error),
      });
      return false;
    } finally {
      this.requesting = false;
    }
  }
  purchasePlan(kind: PlanKind): Promise<boolean | null> {
    return this.purchase(PLAN_PRODUCTS[kind].productId);
  }
  purchaseRemoveAds(): Promise<boolean | null> {
    return this.purchase(IAP_PRODUCTS.REMOVE_ADS);
  }
  purchaseShards(productId: string): Promise<boolean | null> {
    return this.purchase(productId);
  }
  async restorePurchases(): Promise<string> {
    try {
      await this.initialize();
      if (!this.connection) return i18n.t('iap.restoreRequiresApp');
      const { credited, entitlement } = await this.purchases.restore();
      let restored = '';
      if (entitlement.pro) restored = i18n.t('iap.proRestored');
      else if (entitlement.remove_ads) restored = i18n.t('iap.adsRestored');
      if (credited) {
        return [restored, i18n.t('iap.diamondsCredited', { count: credited })]
          .filter(Boolean)
          .join('\n');
      }
      return restored || i18n.t('iap.noneFound');
    } catch {
      return i18n.t('iap.restoreFailed');
    }
  }
  getRemoveAdsPrice(): string | undefined {
    return this.getProductPrice(IAP_PRODUCTS.REMOVE_ADS);
  }
  getPlanPrice(kind: PlanKind): string | undefined {
    return this.getProductPrice(PLAN_PRODUCTS[kind].productId);
  }
  getProductPrice(productId: string): string | undefined {
    return Object.values(this.packages).find((pack) => pack?.productId === productId)?.price;
  }
  hasSubscriptionPrices(): boolean {
    return !!this.getPlanPrice('yearly') && !!this.getPlanPrice('monthly');
  }
  canPurchaseShards(productId?: string): boolean {
    return SHARD_PACKS.some(
      (pack) =>
        (!productId || productId === pack.productId) && !!this.getProductPrice(pack.productId),
    );
  }
  entitlementLookupCompleted(): boolean {
    return this.entitlementChecked;
  }
  isAvailable(): boolean {
    return this.hasSubscriptionPrices() || !!this.getRemoveAdsPrice();
  }
}
function planTier(entitlement: PurchaseUpdate['entitlement']): PlanTier {
  if (entitlement.pro) {
    return entitlement.source === 'Monthly' ? 'pro_monthly' : 'pro_yearly';
  }
  if (entitlement.remove_ads) return 'removeads';
  return 'free';
}

export const iapManager = new IAPManager();
