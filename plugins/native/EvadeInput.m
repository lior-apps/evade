#import <React/RCTViewManager.h>
#import <React/RCTView.h>
#import <GameController/GameController.h>
#include <math.h>

@interface EvadeInputView : RCTView
@property(nonatomic, copy) RCTDirectEventBlock onInput;
@end
@implementation EvadeInputView
- (BOOL)canBecomeFirstResponder { return YES; }
- (void)didMoveToWindow {
  [super didMoveToWindow];
  if (self.window) {
    [self becomeFirstResponder];
    [[NSNotificationCenter defaultCenter] addObserver:self selector:@selector(connect:) name:GCControllerDidConnectNotification object:nil];
    [[NSNotificationCenter defaultCenter] addObserver:self selector:@selector(disconnect:) name:GCControllerDidDisconnectNotification object:nil];
    for (GCController *controller in GCController.controllers) [self attach:controller];
  } else {
    [[NSNotificationCenter defaultCenter] removeObserver:self];
    for (GCController *controller in GCController.controllers) controller.extendedGamepad.valueChangedHandler = nil;
  }
}
- (void)disconnect:(NSNotification *)notification { if (self.onInput) self.onInput(@{@"reset": @YES}); }
- (void)connect:(NSNotification *)notification { [self attach:notification.object]; }
- (void)attach:(GCController *)controller {
  __weak EvadeInputView *weakSelf = self;
  controller.extendedGamepad.valueChangedHandler = ^(GCExtendedGamepad *pad, GCControllerElement *element) {
    EvadeInputView *view = weakSelf;
    if (!view.onInput) return;
    float x = fabsf(pad.leftThumbstick.xAxis.value) > 0.15 ? pad.leftThumbstick.xAxis.value : pad.dpad.xAxis.value;
    float y = fabsf(pad.leftThumbstick.yAxis.value) > 0.15 ? -pad.leftThumbstick.yAxis.value : -pad.dpad.yAxis.value;
    view.onInput(@{@"x": @(x), @"y": @(y), @"start": @(pad.buttonA.isPressed), @"quit": @(pad.buttonB.isPressed)});
  };
}
- (void)pressesBegan:(NSSet<UIPress *> *)presses withEvent:(UIPressesEvent *)event { [self keys:presses down:YES]; [super pressesBegan:presses withEvent:event]; }
- (void)pressesEnded:(NSSet<UIPress *> *)presses withEvent:(UIPressesEvent *)event { [self keys:presses down:NO]; [super pressesEnded:presses withEvent:event]; }
- (void)pressesCancelled:(NSSet<UIPress *> *)presses withEvent:(UIPressesEvent *)event { [self keys:presses down:NO]; [super pressesCancelled:presses withEvent:event]; }
- (void)keys:(NSSet<UIPress *> *)presses down:(BOOL)down {
  for (UIPress *press in presses) {
    NSString *key = press.key.charactersIgnoringModifiers.lowercaseString;
    if (!key || !self.onInput) continue;
    self.onInput(@{@"key": key, @"down": @(down)});
  }
}
@end
@interface EvadeInputManager : RCTViewManager
@end
@implementation EvadeInputManager
RCT_EXPORT_MODULE(EvadeInput)
RCT_EXPORT_VIEW_PROPERTY(onInput, RCTDirectEventBlock)
- (UIView *)view { return [EvadeInputView new]; }
+ (BOOL)requiresMainQueueSetup { return YES; }
@end
