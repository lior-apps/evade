import { saleDeadline } from '@lior-apps/app-kit';
import type { Flags } from './flags';

export function saleBadge(flags: Flags, product: string, today: Date): string | null {
  const { sale_label: label, sale_percent: percent, sale_ends: ends, sale_product: target } = flags;
  if (!label.trim() || target !== product || percent <= 0 || percent > 99) return null;
  const day = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, '0'),
    String(today.getDate()).padStart(2, '0'),
  ].join('-');
  if (!saleDeadline(day, ends)) return null;
  const end = new Date(`${ends}T00:00:00Z`);
  const date = end.toLocaleDateString('en-US', { month: 'long', day: 'numeric', timeZone: 'UTC' });
  return `${label.trim()}: ${percent}% off until ${date}`;
}
