import type { Flags } from '../config/flags';
export interface RunPolicy {
  sessions: number;
  runs: number;
  day: string;
  shown: number;
  lastShown: number;
  ratingRequested: boolean;
}
export const EMPTY_RUN_POLICY: RunPolicy = {
  sessions: 0,
  runs: 0,
  day: '',
  shown: 0,
  lastShown: 0,
  ratingRequested: false,
};
export function canShowRunAd(state: RunPolicy, flags: Flags, now: number): boolean {
  return (
    flags.ads_interstitial_enabled &&
    (state.sessions ?? 1) >= flags.ads_interstitial_min_session &&
    state.runs >= flags.ads_interstitial_after_tasks &&
    now - state.lastShown >= flags.ads_interstitial_min_interval_s * 1000 &&
    (state.day === new Date(now).toISOString().slice(0, 10) ? state.shown : 0) <
      flags.ads_interstitial_daily_cap
  );
}
