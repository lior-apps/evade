export interface NumericFlagSpec {
  min: number;
  max: number;
  step: number;
}

export const NUMERIC_FLAG_SPECS = {
  enemySpeedMultiplier: { min: 0.5, max: 3, step: 0.25 },
  startAtSeconds: { min: 0, max: 120, step: 10 },
} as const satisfies Record<'enemySpeedMultiplier' | 'startAtSeconds', NumericFlagSpec>;

export function stepNumericFlag(current: number, direction: -1 | 1, spec: NumericFlagSpec): number {
  const base = Number.isFinite(current) ? current : spec.min;
  const next = base + direction * spec.step;
  const clamped = Math.min(spec.max, Math.max(spec.min, next));
  // Round to 4 decimal places to avoid floating-point noise (e.g. 0.7500000000000001).
  return Math.round(clamped * 10000) / 10000;
}

export function getNextTutorialStep(
  currentStep: number,
  totalSteps: number,
): { nextStep: number; done: boolean } {
  if (totalSteps <= 0 || currentStep >= totalSteps - 1) {
    return { nextStep: Math.max(0, totalSteps - 1), done: true };
  }
  return { nextStep: Math.max(0, currentStep + 1), done: false };
}

export interface DebugAnalyticsEntry {
  id?: number;
  name: string;
  params?: Record<string, unknown>;
  timestamp?: number | string;
}

export function readDebugEventLog(
  analyticsModule: Record<string, unknown>,
  limit = 50,
): DebugAnalyticsEntry[] | null {
  const getter = analyticsModule.getDebugEventLog;
  if (typeof getter !== 'function') {
    return null;
  }
  const raw = getter();
  if (!Array.isArray(raw)) {
    return [];
  }
  return raw.slice(-limit).map((item: unknown): DebugAnalyticsEntry => {
    if (typeof item === 'string') {
      return { name: item };
    }
    if (isRecord(item)) {
      const record = item;
      const name = (() => {
        if (typeof record.name === 'string') {
          return record.name;
        }
        if (typeof record.event === 'string') {
          return record.event;
        }
        return JSON.stringify(record);
      })();
      const rawParams = record.props ?? record.params;
      const params = isRecord(rawParams) ? rawParams : undefined;
      const timestamp =
        typeof record.timestamp === 'number' || typeof record.timestamp === 'string'
          ? record.timestamp
          : undefined;
      return { id: typeof record.id === 'number' ? record.id : undefined, name, params, timestamp };
    }
    return { name: String(item) };
  });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object';
}
