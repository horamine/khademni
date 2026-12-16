import { Injectable, Injector, computed, signal, effect, inject } from '@angular/core';
import { Directionality, Direction } from '@angular/cdk/bidi';
import { DateAdapter } from '@angular/material/core';
import { TranslateService } from '@ngx-translate/core';
import { ToastrService } from 'ngx-toastr';
import { take } from 'rxjs';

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
  private readonly injector = inject(Injector);

  readonly theme = signal<Theme>(this.loadTheme());
  /** The language on screen: it changes only once its translations are there. */
  readonly lang = signal<Lang>(this.loadLang());
  /** The language last asked for, maybe still loading. */
  private requested: Lang = this.lang();
  /** fr-FR or ar-TN, for Intl formatters. */
  readonly locale = computed(() => LOCALES[this.lang()]);
  /** rtl in Arabic. */
  readonly dir = computed<Direction>(() => (this.lang() === 'ar' ? 'rtl' : 'ltr'));

  constructor() {
    // Missing Arabic keys fall back to French.
    this.translate.setFallbackLang('fr');
    // Applied right away: the app must not render a frame in the wrong direction.
    // The app initializer waits for the translations before the first render.
    this.applyLang(this.lang());
    this.load(this.lang());

    effect(() => {
      const t = this.theme();
      document.documentElement.setAttribute('data-theme', t);
      localStorage.setItem('theme', t);
    });
  }

  private applyLang(l: Lang): void {
    localStorage.setItem('lang', l);
    const dir: Direction = l === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = l;
    document.documentElement.dir = dir;
    this.applyDirection(dir);
    // Month and day names of the Material calendar
    this.dateAdapter?.setLocale(LOCALES[l]);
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
    this.setLang(this.requested === 'fr' ? 'ar' : 'fr');
  }

  /**
   * Turns the page to the language once its translations are loaded, never before:
   * no page right to left with French texts while ar.json is on its way, or if it never comes.
   */
  setLang(l: Lang): void {
    if (l === this.requested) return;
    this.load(l);
  }

  private load(l: Lang): void {
    this.requested = l;
    this.translate.use(l).pipe(take(1)).subscribe({
      next: () => {
        if (this.requested !== l) return; // the other language was asked for meanwhile
        this.lang.set(l);
        this.applyLang(l);
      },
      error: () => {
        // ngx-translate keeps the failed request: forget it, so the next click asks again.
        this.translate.resetLang(l);
        if (this.requested !== l) return;
        // Stays in the language on screen (French if the saved one never loaded), and says so.
        const back: Lang = l === this.lang() ? 'fr' : this.lang();
        this.requested = back;
        this.lang.set(back);
        this.translate.use(back);
        this.applyLang(back);
        this.toastr()?.error(this.translate.instant('COMMON.LANG_FAILED'));
      }
    });
  }

  /** Not every test provides the toasts. */
  private toastr(): ToastrService | null {
    try {
      return this.injector.get(ToastrService, null);
    } catch {
      return null;
    }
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
