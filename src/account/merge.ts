// TypeScript port of app-kit::sync. Hermes has no built-in WebAssembly runtime.
export interface SyncRecord {
  id: string;
  updated_at: number;
  deleted: boolean;
  payload: string;
}
// Rust compares UTF-8 bytes, whose order follows Unicode scalar values.
function compare(a: string, b: string) {
  const left = [...a],
    right = [...b];
  for (let i = 0; i < Math.min(left.length, right.length); i++) {
    const delta = (left[i]?.codePointAt(0) ?? 0) - (right[i]?.codePointAt(0) ?? 0);
    if (delta) return delta;
  }
  return left.length - right.length;
}
function beats(a: SyncRecord, b: SyncRecord): boolean {
  if (a.updated_at !== b.updated_at) return a.updated_at > b.updated_at;
  if (a.deleted !== b.deleted) return a.deleted;
  return compare(a.payload, b.payload) > 0;
}
function winners(records: SyncRecord[]): Map<string, SyncRecord> {
  const result = new Map<string, SyncRecord>();
  for (const record of records) {
    const previous = result.get(record.id);
    if (!previous || beats(record, previous)) result.set(record.id, record);
  }
  return result;
}
export function merge(local: SyncRecord[], remote: SyncRecord[]) {
  const left = winners(local);
  const right = winners(remote);
  const merged = [...winners([...local, ...remote]).values()].sort((a, b) => compare(a.id, b.id));
  const missing = (side: Map<string, SyncRecord>) =>
    merged.filter((record) => {
      const previous = side.get(record.id);
      return !previous || beats(record, previous);
    });
  return { merged, to_upload: missing(right), to_apply_locally: missing(left) };
}
export function pruneTombstones(records: SyncRecord[], now: number, keep: number) {
  return records.filter(
    (record) => !record.deleted || Math.max(0, now - record.updated_at) <= keep,
  );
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
  return { id, updated_at, deleted, payload };
}
