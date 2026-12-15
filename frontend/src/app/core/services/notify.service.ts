import { Injectable, inject } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import { ToastrService } from 'ngx-toastr';

/**
 * Toasts in the active language: callers pass a translation key, never a sentence.
 */
@Injectable({ providedIn: 'root' })
export class NotifyService {
  private readonly toastr = inject(ToastrService);
  private readonly translate = inject(TranslateService);

  success(key: string, params?: Record<string, unknown>): void {
    this.toastr.success(this.text(key, params), undefined, this.options());
  }

  info(key: string, params?: Record<string, unknown>): void {
    this.toastr.info(this.text(key, params), undefined, this.options());
  }

  warning(key: string, params?: Record<string, unknown>): void {
    this.toastr.warning(this.text(key, params), undefined, this.options());
  }

  /**
   * After an action, a discreet word with what comes next: « Dossier déposé — prochaine étape : … ».
   * Both parts are translation keys (NEXT.DONE.<…> and NEXT.STEP.<…>).
   */
  next(doneKey: string, nextKey: string, params?: Record<string, unknown>): void {
    const text = this.text('NEXT.FORMAT', { done: this.text(doneKey, params), next: this.text(nextKey, params) });
    this.toastr.success(text, undefined, { ...this.options(), timeOut: 7000 });
  }

  error(key: string, params?: Record<string, unknown>): void {
    this.toastr.error(this.text(key, params), undefined, this.options());
  }

  /**
   * Toasts come from the reading side: top right in French, top left in Arabic.
   * (ThemeService is not injected here: the interceptor uses this service while
   * ThemeService is still loading the translations, which would be a cycle.)
   */
  private options() {
    return { positionClass: this.translate.getCurrentLang() === 'ar' ? 'toast-top-left' : 'toast-top-right' };
  }

  private text(key: string, params?: Record<string, unknown>): string {
    return this.translate.instant(key, params);
  }
}
