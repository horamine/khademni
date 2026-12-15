import { Pipe, PipeTransform, inject } from '@angular/core';
import { ThemeService } from '../../core/services/theme.service';

export type LocalDateFormat = 'short' | 'long' | 'dateTime' | 'time' | 'monthYear';

/** Khademni shows every time at the time of Tunis, whatever the zone of the browser. */
export const KHADEMNI_TIME_ZONE = 'Africa/Tunis';

const FORMATS: Record<LocalDateFormat, Intl.DateTimeFormatOptions> = {
  // 10/12/2026 — tables and lists
  short: { day: '2-digit', month: '2-digit', year: 'numeric' },
  // 10 décembre 2026 / 10 ديسمبر 2026 — inside sentences
  long: { day: 'numeric', month: 'long', year: 'numeric' },
  // 10/12/2026 14:05 / 10/12/2026، 02:05 م
  dateTime: { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' },
  // 14:05
  time: { hour: '2-digit', minute: '2-digit' },
  // juin 2026 / يونيو 2026 — « Membre depuis … »
  monthYear: { month: 'long', year: 'numeric' },
};

/**
 * Formats a date in the active interface language (fr-FR or ar-TN), at the time of Tunis.
 * The API sends times with their offset ("2026-12-14T21:40:00+01:00"); a calendar day
 * ("2026-12-10") stays that day everywhere. Impure so that it follows a language switch.
 */
@Pipe({ name: 'localDate', standalone: true, pure: false })
export class LocalDatePipe implements PipeTransform {
  private readonly theme = inject(ThemeService);
  private static readonly formatters = new Map<string, Intl.DateTimeFormat>();

  transform(value: string | number | Date | null | undefined, format: LocalDateFormat = 'short'): string {
    return formatLocalDate(value, this.theme.locale(), format);
  }

  static formatter(locale: string, format: LocalDateFormat, timeZone: string): Intl.DateTimeFormat {
    const key = `${locale}|${format}|${timeZone}`;
    let f = this.formatters.get(key);
    if (!f) {
      f = new Intl.DateTimeFormat(locale, { ...FORMATS[format], timeZone });
      this.formatters.set(key, f);
    }
    return f;
  }
}

export function formatLocalDate(value: string | number | Date | null | undefined, locale: string,
                                format: LocalDateFormat = 'short'): string {
  if (value === null || value === undefined || value === '') return '';
  // A calendar day has no time: read it at midnight UTC and format it in UTC, so it never moves
  const day = typeof value === 'string' ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(value) : null;
  const date = day ? new Date(Date.UTC(Number(day[1]), Number(day[2]) - 1, Number(day[3])))
    : value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return LocalDatePipe.formatter(locale, format, day ? 'UTC' : KHADEMNI_TIME_ZONE).format(date);
}
