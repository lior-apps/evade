import type { SyncRecord } from '@lior-apps/app-kit';

export function record(id: string, value: unknown, updated_at_ms = Date.now()): SyncRecord {
  return { id, payload: JSON.stringify(value), updated_at_ms, deleted: false };
}
export function transaction(id: string, amount: number, kind: string, grant?: string) {
  return record(id, { amount, kind, ...(grant ? { grant } : {}) }, 0);
}
export function ledgerTotals(records: SyncRecord[]) {
  let balance = 0;
  let totalEarned = 0;
  let totalSpent = 0;
  const processedGrants: string[] = [];
  for (const entry of records.filter((entry) => entry.id.startsWith('tx:') && !entry.deleted)) {
    const value: unknown = JSON.parse(entry.payload);
    if (
      !value ||
      typeof value !== 'object' ||
      !('amount' in value) ||
      typeof value.amount !== 'number' ||
      !Number.isSafeInteger(value.amount)
    )
      throw new Error('Invalid shard transaction');
    balance += value.amount;
    totalEarned += Math.max(0, value.amount);
    totalSpent += Math.max(0, -value.amount);
    if ('grant' in value && typeof value.grant === 'string') processedGrants.push(value.grant);
  }
  if (![balance, totalEarned, totalSpent].every(Number.isSafeInteger))
    throw new Error('Shard balance overflow');
  return { balance, totalEarned, totalSpent, processedGrants };
}
