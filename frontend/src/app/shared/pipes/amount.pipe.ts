import { Pipe, PipeTransform, inject } from '@angular/core';
import { ThemeService } from '../../core/services/theme.service';

/** Locale used by Intl for each interface language: 2 600 in French, 2.600 in Tunisian Arabic. */
const LOCALES: Record<string, string> = { fr: 'fr-FR', ar: 'ar-TN' };

/**
 * Formats an amount with no decimals in the active interface language.
 * Impure so that it follows a language switch; the formatter is cached per language.
 */
@Pipe({ name: 'amount', standalone: true, pure: false })
export class AmountPipe implements PipeTransform {
  private readonly theme = inject(ThemeService);
  private static readonly formatters = new Map<string, Intl.NumberFormat>();

  transform(value: number | string | null | undefined): string {
    if (value === null || value === undefined || value === '') return '';
    const n = Number(value);
    if (Number.isNaN(n)) return '';
    return AmountPipe.formatter(LOCALES[this.theme.lang()] ?? 'fr-FR').format(n);
  }

  private static formatter(locale: string): Intl.NumberFormat {
    let f = this.formatters.get(locale);
    if (!f) {
      f = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
      this.formatters.set(locale, f);
    }
    return f;
  }
}
