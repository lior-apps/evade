export { useCommerceStore as useShardStore } from './commerceStore';

export function calculateShardsFromScore(score: number): number {
  return Math.floor(score / 100);
}
