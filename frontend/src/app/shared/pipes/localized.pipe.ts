import { Pipe, PipeTransform, inject } from '@angular/core';
import { ThemeService } from '../../core/services/theme.service';

/**
 * Picks the field of the interface language in an object written in both:
 * `trade | localized:'name'` gives nameFr in French and nameAr in Arabic
 * (the French text stands in when the Arabic one is empty).
 * Impure so that it follows a language switch.
 */
@Pipe({ name: 'localized', standalone: true, pure: false })
export class LocalizedPipe implements PipeTransform {
  private readonly theme = inject(ThemeService);

  transform(value: object | null | undefined, field: string): string {
    if (!value) return '';
    const record = value as Record<string, unknown>;
    const fr = record[`${field}Fr`];
    const ar = record[`${field}Ar`];
    const text = this.theme.lang() === 'ar' && typeof ar === 'string' && ar.trim() ? ar : fr;
    return typeof text === 'string' ? text : '';
  }
}
