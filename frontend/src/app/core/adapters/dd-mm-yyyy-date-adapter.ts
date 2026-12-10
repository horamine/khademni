import { Injectable } from '@angular/core';
import { MatDateFormats, NativeDateAdapter } from '@angular/material/core';

/** Format used to type and display dates in datepicker inputs. */
export const DD_MM_YYYY = 'DD/MM/YYYY';

export const DD_MM_YYYY_DATE_FORMATS: MatDateFormats = {
  parse: { dateInput: DD_MM_YYYY },
  display: {
    dateInput: DD_MM_YYYY,
    monthLabel: { month: 'short' },
    monthYearLabel: { year: 'numeric', month: 'short' },
    dateA11yLabel: { year: 'numeric', month: 'long', day: 'numeric' },
    monthYearA11yLabel: { year: 'numeric', month: 'long' },
  },
};

/**
 * The native adapter parses typed text with Date.parse(), which reads
 * "10/12/2026" as October 12th and rejects "31/12/2026".
 * This adapter reads and writes inputs as DD/MM/YYYY (separators / - or .).
 */
@Injectable()
export class DdMmYyyyDateAdapter extends NativeDateAdapter {
  override parse(value: unknown, parseFormat?: unknown): Date | null {
    if (typeof value !== 'string') {
      return super.parse(value, parseFormat);
    }
    const text = value.trim();
    if (!text) {
      return null;
    }
    const match = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(text);
    if (!match) {
      return this.invalid();
    }
    const day = Number(match[1]);
    const month = Number(match[2]) - 1;
    const year = Number(match[3]);
    const date = new Date(year, month, day);
    // Rejects impossible dates such as 31/02/2026 (Date would roll them over).
    if (date.getFullYear() !== year || date.getMonth() !== month || date.getDate() !== day) {
      return this.invalid();
    }
    return date;
  }

  /** The week starts on Monday, in French as in Arabic (Tunisia). */
  override getFirstDayOfWeek(): number {
    return 1;
  }

  override format(date: Date, displayFormat: object | string): string {
    if (displayFormat === DD_MM_YYYY) {
      return toDdMmYyyy(date);
    }
    return super.format(date, displayFormat as object);
  }
}

const pad = (n: number) => String(n).padStart(2, '0');

function toDdMmYyyy(date: Date): string {
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
}

/**
 * Formats a date as YYYY-MM-DD using the local calendar day.
 * toISOString() would convert to UTC first: local midnight in UTC+1 is
 * 23:00 the previous day in UTC, which shifted contract dates by one day.
 */
export function toLocalIsoDate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
