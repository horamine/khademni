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
