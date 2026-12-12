import { NativeModules, Platform } from 'react-native';
import { isUITest } from '../config/flags';

// Google Play purchases are automatic. StoreKit 2 needs Firebase's verified native API.
export function logStoreTransaction(productID: string, transactionID: string): void {
  if (Platform.OS !== 'ios' || isUITest()) return;
  const native:
    | { logTransaction: (product: string, transaction: string) => Promise<boolean> }
    | undefined = NativeModules.EvadePurchaseAnalytics;
  if (!native) {
    console.warn('Purchase analytics native module is unavailable');
    return;
  }
  void native
    .logTransaction(productID, transactionID)
    .then((logged) => {
      if (!logged) console.warn('Purchase analytics could not find the verified store transaction');
    })
    .catch((error: unknown) => console.warn('Purchase analytics failed', error));
}
