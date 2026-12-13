import { Platform } from 'react-native';
import Purchases, { type CustomerInfo, type PurchasesPackage } from 'react-native-purchases';
import { create } from 'zustand';
import { trackIapCompleted, trackIapFailed, trackIapInitiated } from '../analytics';
import { logStoreTransaction } from '../analytics/storeTransaction';
import i18n from '../i18n';
import { useCommerceStore, waitForCommerce } from '../state/commerceStore';
import { usePurchaseStore } from '../state/purchaseStore';
import { isExpoGo, isWeb } from '../utils/environment';
import { PRODUCT_CATALOG } from './catalog';
import { IAP_PRODUCTS, SHARD_PACKS } from './constants';
import { REVENUECAT_KEYS } from './keys';

export const useStoreProducts = create<{ revision: number }>(() => ({ revision: 0 }));
class IAPManager {
  private connection: Promise<void> | null = null;
  private packages: PurchasesPackage[] = [];
  private entitlementChecked = false;
  private requesting = false;
  private reconciliation = Promise.resolve(0);

  async initialize(): Promise<void> {
    if (isWeb || isExpoGo || !['ios', 'android'].includes(Platform.OS)) return;
    if (!this.connection) {
      this.connection = this.connect();
      return this.connection;
    }
    await this.connection;
    if (!this.packages.length) await this.loadPackages();
  }
  async logIn(uid: string): Promise<void> {
    await this.initialize();
    const { customerInfo } = await Purchases.logIn(uid);
    await this.reconcile(customerInfo);
  }
  async logOut(): Promise<void> {
    await this.initialize();
    if (!(await Purchases.isAnonymous())) await this.reconcile(await Purchases.logOut());
  }
  private async connect(): Promise<void> {
    Purchases.configure({
      apiKey: Platform.OS === 'ios' ? REVENUECAT_KEYS.rcIosKey : REVENUECAT_KEYS.rcAndroidKey,
    });
    Purchases.addCustomerInfoUpdateListener((info) => {
      void this.reconcile(info).catch((error: unknown) =>
        console.warn('Purchase delivery failed', error),
      );
    });
    try {
      await this.reconcile(await Purchases.getCustomerInfo());
    } catch (error) {
      console.warn('RevenueCat customer info failed', error);
    }
    await this.loadPackages();
  }
  private async loadPackages(): Promise<void> {
    try {
      const offering = (await Purchases.getOfferings()).current;
      this.packages = (offering?.availablePackages ?? []).filter((pack) =>
        Object.values(PRODUCT_CATALOG).some(
          (item) =>
            item.packageId === pack.identifier && item.productId === pack.product.identifier,
        ),
      );
      console.info(
        'RevenueCat packages',
        this.packages.map((pack) => `${pack.identifier}: ${pack.product.priceString}`),
      );
    } catch (error) {
      console.warn('RevenueCat offerings failed', error);
    }
    useStoreProducts.setState((state) => ({ revision: state.revision + 1 }));
  }
  private reconcile(info: CustomerInfo): Promise<number> {
    this.reconciliation = this.reconciliation
      .catch((error: unknown) => console.warn('Retrying purchase delivery', error))
      .then(async () => {
        await waitForCommerce();
        let credited = 0;
        usePurchaseStore.getState().setAdsRemoved(!!info.entitlements.active.remove_ads);
        this.entitlementChecked = true;
        for (const transaction of info.nonSubscriptionTransactions) {
          const pack = SHARD_PACKS.find((item) => item.productId === transaction.productIdentifier);
          if (!pack || !transaction.transactionIdentifier) continue;
          const credit = await useCommerceStore.getState().applyPurchaseGrant({
            id: transaction.transactionIdentifier,
            shards: pack.shards,
          });
          if (credit > 0) {
            credited += credit;
            trackIapCompleted({ product_id: pack.productId, shards_granted: credit });
            logStoreTransaction(pack.productId, transaction.transactionIdentifier);
          }
        }
        return credited;
      });
    return this.reconciliation;
  }
  private async purchase(productId: string): Promise<boolean | null> {
    await this.initialize();
    const pack = this.packages.find(
      (item) => item.product.identifier === productId && item.product.priceString,
    );
    if (!pack || this.requesting) return false;
    this.requesting = true;
    trackIapInitiated({ product_id: productId, price: pack.product.priceString });
    try {
      const { customerInfo, transaction } = await Purchases.purchasePackage(pack);
      await this.reconcile(customerInfo);
      if (productId === IAP_PRODUCTS.REMOVE_ADS) {
        if (!customerInfo.entitlements.active.remove_ads) return false;
        logStoreTransaction(productId, transaction.transactionIdentifier);
        trackIapCompleted({
          product_id: productId,
          price: pack.product.priceString,
          shards_granted: 0,
        });
      }
      return true;
    } catch (error) {
      if (
        error &&
        typeof error === 'object' &&
        'userCancelled' in error &&
        error.userCancelled === true
      )
        return null;
      trackIapFailed({
        product_id: productId,
        error: error instanceof Error ? error.message : String(error),
      });
      return false;
    } finally {
      this.requesting = false;
    }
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
      const info = await Purchases.restorePurchases();
      const credited = await this.reconcile(info);
      const restored = info.entitlements.active.remove_ads ? i18n.t('iap.adsRestored') : '';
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
  getProductPrice(productId: string): string | undefined {
    return (
      this.packages.find((pack) => pack.product.identifier === productId)?.product.priceString ||
      undefined
    );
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
    return !!this.getRemoveAdsPrice();
  }
}
export const iapManager = new IAPManager();
