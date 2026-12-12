#import <React/RCTBridgeModule.h>
#import <React/RCTViewManager.h>

@interface RCT_EXTERN_MODULE(EvadeScoreCard, NSObject)
RCT_EXTERN_METHOD(share:(nonnull NSNumber *)score
                  seconds:(nonnull NSNumber *)seconds
                  resolver:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject)
@end

@interface EvadeShareIconManager : RCTViewManager
@end

@implementation EvadeShareIconManager
RCT_EXPORT_MODULE(EvadeShareIcon)

- (UIView *)view {
  UIImageView *icon = [[UIImageView alloc] initWithImage:[UIImage systemImageNamed:@"square.and.arrow.up"]];
  icon.tintColor = UIColor.whiteColor;
  icon.contentMode = UIViewContentModeScaleAspectFit;
  return icon;
}
@end
