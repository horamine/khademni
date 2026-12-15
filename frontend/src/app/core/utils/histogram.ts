/** Periods of the dashboard histogram: 7 days, 30 days (one bar per day) or 6 months (one per month). */
export type Period = '7d' | '30d' | '6m';
export const PERIODS: Period[] = ['7d', '30d', '6m'];

export interface Dated {
  date: string | null | undefined;
  status: string | null | undefined;
}

export interface Histogram {
  labels: string[];
  data: number[];
  total: number;
}

/** Same calendar day, in local time. */
function dayKey(d: Date): string {
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

/**
 * Counts the items per day or per month over the period ending today, keeping only the
 * statuses chosen (all of them when `statuses` is empty). Items outside the period are left out.
 */
export function histogram(items: Dated[], period: Period, statuses: readonly string[] = [],
                          now = new Date(), locale = 'fr-FR'): Histogram {
  const kept = items.filter(i => !statuses.length || (i.status && statuses.includes(i.status)));
  const buckets: { key: string; label: string }[] = [];
  if (period === '6m') {
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const label = d.toLocaleDateString(locale, { month: 'short' }).replace('.', '');
      buckets.push({ key: `${d.getFullYear()}-${d.getMonth()}`, label: label.charAt(0).toUpperCase() + label.slice(1) });
    }
  } else {
    const days = period === '7d' ? 7 : 30;
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const label = period === '7d'
        ? d.toLocaleDateString(locale, { weekday: 'short' }).replace('.', '')
        : d.toLocaleDateString(locale, { day: 'numeric', month: 'numeric' });
      buckets.push({ key: dayKey(d), label });
    }
  }
  const index = new Map(buckets.map((b, i) => [b.key, i]));
  const data = buckets.map(() => 0);
  for (const item of kept) {
    if (!item.date) continue;
    const date = new Date(item.date);
    if (isNaN(date.getTime())) continue;
    const key = period === '6m' ? `${date.getFullYear()}-${date.getMonth()}` : dayKey(date);
    const i = index.get(key);
    if (i !== undefined) data[i]++;
  }
  return { labels: buckets.map(b => b.label), data, total: data.reduce((a, b) => a + b, 0) };
}

/** A share in percent, rounded; null when there is nothing to divide. */
export function percent(part: number, whole: number): number | null {
  return whole > 0 ? Math.round((100 * part) / whole) : null;
}
