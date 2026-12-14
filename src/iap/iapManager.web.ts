import { create } from 'zustand';
import i18n from '../i18n';
export const useStoreProducts = create<{ revision: number }>(() => ({ revision: 0 }));
export const iapManager = {
  async initialize(): Promise<void> {},
  async logIn(_uid: string): Promise<void> {},
  async logOut(): Promise<void> {},
  async purchaseRemoveAds(): Promise<boolean> {
    return false;
  },
  async purchaseShards(_productId: string): Promise<boolean> {
    return false;
  },
  async restorePurchases(): Promise<string> {
    return i18n.t('iap.restoreRequiresApp');
  },
  getRemoveAdsPrice(): string {
    return '';
  },
  getProductPrice(_productId: string): string {
    return '';
  },
  canPurchaseShards(_productId?: string): boolean {
    return false;
  },
  entitlementLookupCompleted(): boolean {
    return false;
  },
  isAvailable(): boolean {
    return false;
  },
};
