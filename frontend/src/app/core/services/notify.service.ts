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
    this.toastr.success(this.text(key, params));
  }

  info(key: string, params?: Record<string, unknown>): void {
    this.toastr.info(this.text(key, params));
  }

  warning(key: string, params?: Record<string, unknown>): void {
    this.toastr.warning(this.text(key, params));
  }

  error(key: string, params?: Record<string, unknown>): void {
    this.toastr.error(this.text(key, params));
  }

  private text(key: string, params?: Record<string, unknown>): string {
    return this.translate.instant(key, params);
  }
}
