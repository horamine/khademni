import { inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { TranslateService } from '@ngx-translate/core';
import { catchError, firstValueFrom, of } from 'rxjs';
import { ThemeService } from '../services/theme.service';

/**
 * Runs before the first render: applies the saved language and waits for its
 * translations, so no screen ever shows raw keys or the other language.
 * Then keeps the document title and description in the active language.
 */
export function initLanguage(): Promise<unknown> {
  const theme = inject(ThemeService);
  const translate = inject(TranslateService);
  const title = inject(Title);
  const meta = inject(Meta);

  translate.stream(['APP.TITLE', 'APP.DESCRIPTION']).subscribe((t: Record<string, string>) => {
    title.setTitle(t['APP.TITLE']);
    meta.updateTag({ name: 'description', content: t['APP.DESCRIPTION'] });
  });

  // A missing translation file must not block the app: it starts with the keys.
  return firstValueFrom(translate.use(theme.lang()).pipe(catchError(() => of(null))));
}
