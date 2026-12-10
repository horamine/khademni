import { Injectable, computed, signal, effect, inject } from '@angular/core';
import { Directionality, Direction } from '@angular/cdk/bidi';
import { DateAdapter } from '@angular/material/core';
import { TranslateService } from '@ngx-translate/core';

export type Theme = 'light' | 'dark';
export type Lang = 'fr' | 'ar';

/** Locale used by Intl and Angular formatting for each interface language. */
export const LOCALES: Record<Lang, string> = { fr: 'fr-FR', ar: 'ar-TN' };

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly translate = inject(TranslateService);
  private readonly directionality = inject(Directionality);
  // Optional: not every test provides a date adapter.
  private readonly dateAdapter = inject(DateAdapter, { optional: true });

  readonly theme = signal<Theme>(this.loadTheme());
  readonly lang = signal<Lang>(this.loadLang());
  /** fr-FR or ar-TN, for Intl formatters. */
  readonly locale = computed(() => LOCALES[this.lang()]);
  /** rtl in Arabic. */
  readonly dir = computed<Direction>(() => (this.lang() === 'ar' ? 'rtl' : 'ltr'));

  constructor() {
    // Missing Arabic keys fall back to French.
    this.translate.setFallbackLang('fr');
    // Applied right away, not in the next effect run: the app must not render
    // a frame in the wrong direction.
    this.applyLang(this.lang());

    effect(() => {
      const t = this.theme();
      document.documentElement.setAttribute('data-theme', t);
      localStorage.setItem('theme', t);
    });

    effect(() => {
      this.applyLang(this.lang());
    });
  }

  private applyLang(l: Lang): void {
    localStorage.setItem('lang', l);
    this.translate.use(l);
    document.documentElement.lang = l;
    document.documentElement.dir = this.dir();
    this.applyDirection(this.dir());
    // Month and day names of the Material calendar
    this.dateAdapter?.setLocale(this.locale());
  }

  /**
   * Material components (sidenav, menus, dialogs, tooltips, form fields) read the
   * CDK Directionality, which only looks at <html dir> once at startup.
   */
  private applyDirection(dir: Direction): void {
    if (this.directionality.value !== dir) {
      this.directionality.valueSignal.set(dir);
      this.directionality.change.emit(dir);
    }
  }

  toggleTheme(): void {
    this.theme.update(t => (t === 'light' ? 'dark' : 'light'));
  }

  toggleLang(): void {
    this.lang.update(l => (l === 'fr' ? 'ar' : 'fr'));
  }

  setLang(l: Lang): void {
    this.lang.set(l);
  }

  setTheme(t: Theme): void {
    this.theme.set(t);
  }

  private loadTheme(): Theme {
    const stored = localStorage.getItem('theme') as Theme | null;
    if (stored === 'light' || stored === 'dark') return stored;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  private loadLang(): Lang {
    const stored = localStorage.getItem('lang') as Lang | null;
    if (stored === 'fr' || stored === 'ar') return stored;
    return 'fr';
  }
}
