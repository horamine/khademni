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

/**
 * Returns chart options laid out for the reading direction: in Arabic, time runs
 * from right to left, the value axis sits on the right and legends read RTL.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function withDirection<T extends Record<string, any> | undefined>(options: T, rtl: boolean): T {
  if (!options) return options;
  const textDirection = rtl ? 'rtl' : 'ltr';
  const plugins = options['plugins'] ?? {};
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const result: Record<string, any> = {
    ...options,
    plugins: {
      ...plugins,
      legend: { ...(plugins.legend ?? {}), rtl, textDirection },
      tooltip: { ...(plugins.tooltip ?? {}), rtl, textDirection },
    },
  };
  if (options['scales']) {
    const { x = {}, y = {}, ...others } = options['scales'];
    result['scales'] = { ...others, x: { ...x, reverse: rtl }, y: { ...y, position: rtl ? 'right' : 'left' } };
  }
  return result as T;
}
