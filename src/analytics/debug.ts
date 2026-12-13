import { getFlags } from '../state/featureFlagStore';
import type { AnalyticsProps, AnalyticsProvider } from './provider';

let sequence = 0;
const events: { id: number; event: string; props: AnalyticsProps; timestamp: number }[] = [];
export const getDebugEventLog = () =>
  events.map((entry) => ({ ...entry, props: { ...entry.props } }));
function record(event: string, props: AnalyticsProps) {
  events.push({ id: ++sequence, event, props: { ...props }, timestamp: Date.now() });
  if (events.length > 50) events.shift();
  // biome-ignore lint/suspicious/noConsole: explicit analytics console toggle in the Debug screen.
  if (getFlags().analyticsConsole) console.log(`[Analytics] ${event}`, props);
}
export const debugProvider: AnalyticsProvider = {
  name: 'debug',
  init() {},
  track: record,
  screen: (name, props) => record('screen_view', { ...props, screen_name: name }),
  identify() {},
  setUserProperties() {},
  reset: () => {
    events.length = 0;
  },
};
