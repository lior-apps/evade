#import <React/RCTBridgeModule.h>

@interface RCT_EXTERN_MODULE(EvadePurchaseAnalytics, NSObject)
RCT_EXTERN_METHOD(logTransaction:(NSString *)productID
                  transactionID:(NSString *)transactionID
                  resolver:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject)
@end
