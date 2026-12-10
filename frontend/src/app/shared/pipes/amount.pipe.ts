import { Pipe, PipeTransform, inject } from '@angular/core';
import { ThemeService } from '../../core/services/theme.service';

/** Tunisian dinar, as written in each interface language. */
const CURRENCY: Record<string, string> = { fr: 'DT', ar: 'د.ت' };

/**
 * Formats an amount in dinars with no decimals in the active interface language:
 * "4 800 DT" in French, "4.800 د.ت" in Arabic. Pass false to leave the currency out.
 * Impure so that it follows a language switch; the formatter is cached per language.
 */
@Pipe({ name: 'amount', standalone: true, pure: false })
export class AmountPipe implements PipeTransform {
  private readonly theme = inject(ThemeService);
  private static readonly formatters = new Map<string, Intl.NumberFormat>();

  transform(value: number | string | null | undefined, withCurrency = true): string {
    if (value === null || value === undefined || value === '') return '';
    const n = Number(value);
    if (Number.isNaN(n)) return '';
    const number = AmountPipe.formatter(this.theme.locale()).format(n);
    // No-break space: the amount and its currency never end up on two lines.
    return withCurrency ? `${number} ${CURRENCY[this.theme.lang()]}` : number;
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
