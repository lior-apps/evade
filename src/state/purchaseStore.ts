import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export type PlanTier = 'free' | 'removeads' | 'pro_monthly' | 'pro_yearly';

interface PurchaseState {
  adsRemoved: boolean;
  isPro: boolean;
  plan: PlanTier;
  purchaseDate: string | null;
  setEntitlement: (next: { adsRemoved: boolean; isPro: boolean; plan: PlanTier }) => void;
  /** @deprecated Prefer setEntitlement; kept for call sites that only flip ads. */
  setAdsRemoved: (removed: boolean) => void;
}

function fallbackPlan(isPro: boolean, adsRemoved: boolean): PlanTier {
  if (isPro) return 'pro_yearly';
  if (adsRemoved) return 'removeads';
  return 'free';
}

function field(value: object, key: string): unknown {
  if (!Object.hasOwn(value, key)) return undefined;
  return Reflect.get(value, key);
}

function readPersisted(value: unknown): Partial<PurchaseState> {
  if (!value || typeof value !== 'object') return {};
  const plan = field(value, 'plan');
  const purchaseDate = field(value, 'purchaseDate');
  return {
    adsRemoved: Boolean(field(value, 'adsRemoved')),
    isPro: Boolean(field(value, 'isPro')),
    purchaseDate: typeof purchaseDate === 'string' ? purchaseDate : null,
    plan:
      plan === 'free' || plan === 'removeads' || plan === 'pro_monthly' || plan === 'pro_yearly'
        ? plan
        : undefined,
  };
}

export const usePurchaseStore = create<PurchaseState>()(
  persist(
    (set, get) => ({
      adsRemoved: false,
      isPro: false,
      plan: 'free',
      purchaseDate: null,
      setEntitlement: ({ adsRemoved, isPro, plan }) =>
        set({
          adsRemoved,
          isPro,
          plan,
          purchaseDate:
            adsRemoved || isPro ? (get().purchaseDate ?? new Date().toISOString()) : null,
        }),
      setAdsRemoved: (removed) => {
        const { isPro, plan } = get();
        set({
          adsRemoved: removed || isPro,
          purchaseDate: removed || isPro ? (get().purchaseDate ?? new Date().toISOString()) : null,
          plan: isPro ? plan : fallbackPlan(false, removed),
        });
      },
    }),
    {
      name: 'evade-purchases',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        adsRemoved: state.adsRemoved,
        isPro: state.isPro,
        plan: state.plan,
        purchaseDate: state.purchaseDate,
      }),
      merge: (persisted, current) => {
        const saved = readPersisted(persisted);
        const adsRemoved = saved.adsRemoved ?? false;
        const isPro = saved.isPro ?? false;
        return {
          ...current,
          adsRemoved,
          isPro,
          purchaseDate: saved.purchaseDate ?? current.purchaseDate,
          plan: saved.plan ?? fallbackPlan(isPro, adsRemoved),
        };
      },
    },
  ),
);
