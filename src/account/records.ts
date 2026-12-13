import type { SyncRecord } from '@lior-apps/app-kit';

// Both Firestore and existing AsyncStorage snapshots use updated_at in milliseconds.
export function storedRecord({ updated_at_ms, ...fields }: SyncRecord) {
  return { ...fields, updated_at: updated_at_ms };
}

export function readRecord(value: unknown): SyncRecord {
  if (!value || typeof value !== 'object') throw new Error('Invalid sync record');
  if (!('id' in value && 'updated_at' in value && 'deleted' in value && 'payload' in value))
    throw new Error('Incomplete sync record');
  const { id, updated_at, deleted, payload } = value;
  if (
    typeof id !== 'string' ||
    !id ||
    id.length > 512 ||
    typeof updated_at !== 'number' ||
    !Number.isSafeInteger(updated_at) ||
    updated_at < 0 ||
    typeof deleted !== 'boolean' ||
    typeof payload !== 'string' ||
    payload.length > 100000
  )
    throw new Error('Invalid sync record fields');
  return { id, updated_at_ms: updated_at, deleted, payload };
}
