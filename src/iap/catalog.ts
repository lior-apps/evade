export const PRODUCT_CATALOG = {
  YEARLY: {
    productId: 'com.liorpolak.evade.pro.yearly',
    packageId: '$rc_annual',
    shards: 0,
  },
  MONTHLY: {
    productId: 'com.liorpolak.evade.pro.monthly',
    packageId: '$rc_monthly',
    shards: 0,
  },
  REMOVE_ADS: { productId: 'com.liorpolak.evade.removeads', packageId: 'remove_ads', shards: 0 },
  SHARDS_100: {
    productId: 'com.liorpolak.evade.diamonds100',
    packageId: 'shards_100',
    shards: 100,
  },
  SHARDS_500: {
    productId: 'com.liorpolak.evade.diamonds500',
    packageId: 'shards_500',
    shards: 500,
  },
  SHARDS_1500: {
    productId: 'com.liorpolak.evade.diamonds1500',
    packageId: 'shards_1500',
    shards: 1500,
  },
} as const;

export type PlanKind = 'yearly' | 'monthly' | 'removeAds';

export const PLAN_PRODUCTS: Record<
  PlanKind,
  (typeof PRODUCT_CATALOG)[keyof typeof PRODUCT_CATALOG]
> = {
  yearly: PRODUCT_CATALOG.YEARLY,
  monthly: PRODUCT_CATALOG.MONTHLY,
  removeAds: PRODUCT_CATALOG.REMOVE_ADS,
};
