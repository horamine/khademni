/** Refresh of the live dashboard. */
export const REFRESH_MS = 30_000;

/**
 * Age of an event for « Activité récente »: null under a minute (« à l'instant »), otherwise
 * « il y a 3 min », « il y a 2 h », « hier »… in the language of the interface.
 */
export function relativeTime(at: string, now: Date, locale: string): string | null {
  const seconds = Math.round((now.getTime() - new Date(at).getTime()) / 1000);
  if (seconds < 60) return null;
  const format = new Intl.RelativeTimeFormat(locale, { numeric: 'auto', style: 'short' });
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return format.format(-minutes, 'minute');
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return format.format(-hours, 'hour');
  return format.format(-Math.floor(hours / 24), 'day');
}
