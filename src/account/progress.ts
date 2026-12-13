import type { SyncRecord } from '@lior-apps/app-kit';
import { SOUNDTRACKS } from '../audio/soundtracks';
import { useCommerceStore, waitForCommerce } from '../state/commerceStore';
import { useHighscoreStore } from '../state/highscoreStore';
import { useSettingsStore } from '../state/settingsStore';
import { record } from './ledger';

const keys = [
  'handedness',
  'musicEnabled',
  'soundtrack',
  'sfxEnabled',
  'hapticsEnabled',
  'hasSeenTutorial',
] as const;
let applying = false;
export async function startProgressTracking() {
  await Promise.all([waitForCommerce(), hydrated(useSettingsStore), hydrated(useHighscoreStore)]);
  captureProgress();
  applyProgress(useCommerceStore.getState().records);
  const stops = [
    useSettingsStore.subscribe((state, previous) => {
      if (applying) return;
      for (const key of keys) if (state[key] !== previous[key]) put(`setting:${key}`, state[key]);
    }),
    useHighscoreStore.subscribe((state) => {
      if (applying) return;
      if (!state.scores.length) {
        const tombstones = useCommerceStore
          .getState()
          .records.filter((r) => r.id.startsWith('score:'))
          .map((r) => ({ ...r, deleted: true, updated_at_ms: timestamp() }));
        useCommerceStore.getState().mergeRecords(tombstones);
      }
      captureProgress();
    }),
  ];
  return () => {
    for (const stop of stops) stop();
  };
}
async function hydrated(store: {
  persist: { hasHydrated: () => boolean; onFinishHydration: (fn: () => void) => () => void };
}) {
  if (store.persist.hasHydrated()) return;
  await new Promise<void>((resolve) => {
    const stop = store.persist.onFinishHydration(() => {
      stop();
      resolve();
    });
  });
}
function timestamp() {
  return useCommerceStore
    .getState()
    .records.reduce((time, r) => Math.max(time, r.updated_at_ms + 1), Date.now());
}
function put(id: string, value: unknown, updated_at_ms = timestamp()) {
  useCommerceStore.getState().mergeRecords([record(id, value, updated_at_ms)]);
}
function captureProgress() {
  const state = useCommerceStore.getState();
  for (const key of keys)
    if (!state.records.some((r) => r.id === `setting:${key}`))
      put(
        `setting:${key}`,
        useSettingsStore.getState()[key],
        useSettingsStore.getState()[key] === useSettingsStore.getInitialState()[key]
          ? 0
          : timestamp(),
      );
  for (const entry of useHighscoreStore.getState().scores) {
    const id = `score:${entry.date}:${entry.score}`;
    if (!state.records.some((r) => r.id === id)) put(id, entry);
  }
}
export function applyProgress(records: SyncRecord[]) {
  for (const entry of records) if (!entry.deleted) JSON.parse(entry.payload);
  const scores = records
    .filter((r) => r.id.startsWith('score:') && !r.deleted)
    .map((r) => readScore(r.payload));
  applying = true;
  try {
    useCommerceStore.getState().mergeRecords(records);
    applySettings(records);
    useHighscoreStore.setState({ scores: scores.sort((a, b) => b.score - a.score).slice(0, 10) });
  } finally {
    applying = false;
  }
}
function readScore(payload: string) {
  const value: unknown = JSON.parse(payload);
  if (
    !value ||
    typeof value !== 'object' ||
    !('score' in value && 'date' in value) ||
    typeof value.score !== 'number' ||
    !Number.isSafeInteger(value.score) ||
    value.score < 0 ||
    typeof value.date !== 'string' ||
    !Number.isFinite(Date.parse(value.date))
  )
    throw new Error('Invalid saved score');
  return { score: value.score, date: value.date };
}
function applySettings(records: SyncRecord[]) {
  for (const key of keys) {
    const entry = records.find((r) => r.id === `setting:${key}`);
    if (!entry) continue;
    const value = settingValue(entry, key);
    if (key === 'handedness' && (value === 'left' || value === 'right'))
      useSettingsStore.setState({ handedness: value });
    else if (key === 'soundtrack') {
      const track = SOUNDTRACKS.find((t) => t.id === value);
      if (track) useSettingsStore.setState({ soundtrack: track.id });
    } else if (typeof value === 'boolean' && key !== 'handedness')
      useSettingsStore.setState({ [key]: value });
  }
}

function settingValue(entry: SyncRecord, key: (typeof keys)[number]): unknown {
  return entry.deleted ? useSettingsStore.getInitialState()[key] : JSON.parse(entry.payload);
}
