import { Platform } from 'react-native';
import { PRODUCT_CATALOG } from './catalog';

export const IAP_PRODUCTS = Object.fromEntries(
  Object.entries(PRODUCT_CATALOG).map(([key, product]) => [
    key,
    Platform.OS === 'ios' ? product.ios : product.android,
  ]),
) as Record<keyof typeof PRODUCT_CATALOG, string>;

export const SHARD_PACKS = Object.entries(PRODUCT_CATALOG)
  .filter(([, product]) => product.shards > 0)
  .map(([key, product]) => ({
    productId: IAP_PRODUCTS[key as keyof typeof IAP_PRODUCTS],
    shards: product.shards,
  }));
