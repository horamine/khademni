import { HttpContextToken, HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { Injector, inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { TranslateService } from '@ngx-translate/core';
import { AuthService } from '../services/auth.service';
import { NotifyService } from '../services/notify.service';
import { errorKey } from '../utils/api-error';

/**
 * Statuses a caller expects and handles itself (e.g. 404 "not a member"): no toast for them.
 */
export const HANDLED_STATUSES = new HttpContextToken<number[]>(() => []);

/**
 * Single place where HTTP errors are shown to the user: the translation of the
 * error code sent by the backend, in the active language.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  // Resolved only when an error occurs: translation files are themselves loaded
  // through HttpClient, so injecting these services eagerly would be a cycle.
  const injector = inject(Injector);

  // Login and register pages show their own error message
  const isAuthForm = req.url.includes('/api/auth/login') || req.url.includes('/api/auth/register');

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      if (isAuthForm || req.context.get(HANDLED_STATUSES).includes(error.status)) {
        return throwError(() => error);
      }
      const notify = injector.get(NotifyService);
      if (error.status === 401) {
        injector.get(AuthService).logout();
        notify.warning('ERRORS.SESSION_EXPIRED');
      } else {
        notify.error(errorKey(error, injector.get(TranslateService)));
      }
      return throwError(() => error);
    })
  );
};
