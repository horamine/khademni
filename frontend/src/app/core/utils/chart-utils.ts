/**
 * Counts items per month over the last `months` months (current month included),
 * from their creation dates, with month names in the given locale. Used to build the "over time" line charts with real data.
 */
export function countByMonth(
  dates: (string | undefined | null)[],
  months = 6,
  locale = 'fr-FR'
): { labels: string[]; data: number[] } {
  const now = new Date();
  const buckets: { year: number; month: number; label: string }[] = [];

  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const label = d.toLocaleDateString(locale, { month: 'short' }).replace('.', '');
    buckets.push({ year: d.getFullYear(), month: d.getMonth(), label: label.charAt(0).toUpperCase() + label.slice(1) });
  }

  const data = buckets.map(() => 0);
  for (const value of dates) {
    if (!value) continue;
    const date = new Date(value);
    if (isNaN(date.getTime())) continue;
    const index = buckets.findIndex(b => b.year === date.getFullYear() && b.month === date.getMonth());
    if (index >= 0) data[index]++;
  }

  return { labels: buckets.map(b => b.label), data };
}
