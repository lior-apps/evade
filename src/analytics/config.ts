import { isUITest } from '../config/flags';
export const analyticsConfig = {
  enabled: !isUITest(),
  debug: __DEV__,
};
