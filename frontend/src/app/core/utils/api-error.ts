import { HttpErrorResponse } from '@angular/common/http';
import { TranslateService } from '@ngx-translate/core';

/**
 * Translation key for an HTTP error. The services send a stable "code"
 * (e.g. CONTRACT_DATES_INVALID) translated under ERRORS.<CODE>; an unknown or
 * missing code falls back to a generic message chosen from the status.
 */
export function errorKey(error: HttpErrorResponse, translate: TranslateService, fallback?: string): string {
  if (error.status === 0) return 'ERRORS.NETWORK';
  const code: unknown = error.error?.code;
  if (typeof code === 'string' && /^[A-Z][A-Z0-9_]*$/.test(code)) {
    const key = `ERRORS.${code}`;
    if (translate.instant(key) !== key) return key;
  }
  if (fallback) return fallback;
  if (error.status >= 500) return 'ERRORS.SERVER';
  if (error.status === 401) return 'ERRORS.SESSION_EXPIRED';
  if (error.status === 403) return 'ERRORS.ACCESS_DENIED';
  return 'ERRORS.BAD_REQUEST';
}
