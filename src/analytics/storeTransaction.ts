import { NativeModules, Platform } from 'react-native';
import { isUITest } from '../config/flags';
import { warn } from '../utils/diagnostics';

// Google Play purchases are automatic. StoreKit 2 needs Firebase's verified native API.
export function logStoreTransaction(productID: string, transactionID: string): void {
  if (Platform.OS !== 'ios' || isUITest()) return;
  const native:
    | { logTransaction: (product: string, transaction: string) => Promise<boolean> }
    | undefined = NativeModules.EvadePurchaseAnalytics;
  if (!native) {
    warn('Purchase analytics native module is unavailable');
    return;
  }
  void native
    .logTransaction(productID, transactionID)
    .then((logged) => {
      if (!logged) warn('Purchase analytics could not find the verified store transaction');
    })
    .catch((error: unknown) => warn('Purchase analytics failed', error));
}
