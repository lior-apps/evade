import { Easing, FadeIn, ReduceMotion } from 'react-native-reanimated';

export const reveal = FadeIn.duration(200)
  .easing(Easing.out(Easing.quad))
  .withInitialValues({ opacity: 0.6 })
  .reduceMotion(ReduceMotion.System);
