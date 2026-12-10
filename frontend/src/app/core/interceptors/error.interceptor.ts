import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { ToastrService } from 'ngx-toastr';
import { TranslateService } from '@ngx-translate/core';
import { AuthService } from '../services/auth.service';

/**
 * Single place where HTTP errors are shown to the user, in the active language.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const toastr = inject(ToastrService);
  const translate = inject(TranslateService);

  // Login and register pages show their own error message
  const isAuthForm = req.url.includes('/api/auth/login') || req.url.includes('/api/auth/register');

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      if (isAuthForm) {
        return throwError(() => error);
      }

      const backendMessage = typeof error.error?.message === 'string' ? error.error.message : null;
      const t = (key: string) => translate.instant(key);

      if (error.status === 0) {
        toastr.error(t('ERRORS.NETWORK'));
      } else if (error.status === 401) {
        authService.logout();
        toastr.warning(t('ERRORS.SESSION_EXPIRED'));
      } else if (error.status >= 500) {
        toastr.error(t('ERRORS.SERVER'));
      } else {
        toastr.error(backendMessage ?? t(error.status === 403 ? 'ERRORS.ACCESS_DENIED' : 'ERRORS.BAD_REQUEST'));
      }
      return throwError(() => error);
    })
  );
};
