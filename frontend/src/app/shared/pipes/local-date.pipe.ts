import { Pipe, PipeTransform, inject } from '@angular/core';
import { ThemeService } from '../../core/services/theme.service';

export type LocalDateFormat = 'short' | 'long' | 'dateTime';

const FORMATS: Record<LocalDateFormat, Intl.DateTimeFormatOptions> = {
  // 10/12/2026 — tables and lists
  short: { day: '2-digit', month: '2-digit', year: 'numeric' },
  // 10 décembre 2026 / 10 ديسمبر 2026 — inside sentences
  long: { day: 'numeric', month: 'long', year: 'numeric' },
  // 10/12/2026 14:05 / 10/12/2026، 02:05 م
  dateTime: { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' },
};

/**
 * Formats a date in the active interface language (fr-FR or ar-TN).
 * Impure so that it follows a language switch; formatters are cached.
 */
@Pipe({ name: 'localDate', standalone: true, pure: false })
export class LocalDatePipe implements PipeTransform {
  private readonly theme = inject(ThemeService);
  private static readonly formatters = new Map<string, Intl.DateTimeFormat>();

  transform(value: string | number | Date | null | undefined, format: LocalDateFormat = 'short'): string {
    if (value === null || value === undefined || value === '') return '';
    const date = value instanceof Date ? value : parseDate(value);
    if (Number.isNaN(date.getTime())) return '';
    return LocalDatePipe.formatter(this.theme.locale(), format).format(date);
  }

  private static formatter(locale: string, format: LocalDateFormat): Intl.DateTimeFormat {
    const key = `${locale}|${format}`;
    let f = this.formatters.get(key);
    if (!f) {
      f = new Intl.DateTimeFormat(locale, FORMATS[format]);
      this.formatters.set(key, f);
    }
    return f;
  }
}

/** "2026-12-10" is a calendar day: read it as local midnight, not UTC (which would shift it by a day). */
function parseDate(value: string | number): Date {
  if (typeof value === 'string') {
    const day = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (day) return new Date(Number(day[1]), Number(day[2]) - 1, Number(day[3]));
  }
  return new Date(value);
}
