import { PRODUCT_CATALOG } from './catalog';

export const IAP_PRODUCTS = {
  YEARLY: PRODUCT_CATALOG.YEARLY.productId,
  MONTHLY: PRODUCT_CATALOG.MONTHLY.productId,
  REMOVE_ADS: PRODUCT_CATALOG.REMOVE_ADS.productId,
};

export const SHARD_PACKS = Object.values(PRODUCT_CATALOG).filter((product) => product.shards > 0);
