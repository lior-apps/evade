import { create } from 'zustand';
import i18n from '../i18n';
import type { PlanKind } from './catalog';

export const useStoreProducts = create<{ revision: number }>(() => ({ revision: 0 }));
export const iapManager = {
  async initialize(): Promise<void> {},
  async logIn(_uid: string): Promise<void> {},
  async logOut(): Promise<void> {},
  async reloadPrices(): Promise<void> {},
  async purchasePlan(_kind: PlanKind): Promise<boolean> {
    return false;
  },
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
  getPlanPrice(_kind: PlanKind): string {
    return '';
  },
  getProductPrice(_productId: string): string {
    return '';
  },
  hasSubscriptionPrices(): boolean {
    return false;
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
