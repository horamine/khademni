import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { ToastrService } from 'ngx-toastr';
import { AuthService } from '../services/auth.service';

/**
 * Single place where HTTP errors are shown to the user.
 * The backend returns { status, message } so we display its message directly.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const toastr = inject(ToastrService);

  // Login and register pages show their own error message
  const isAuthForm = req.url.includes('/api/auth/login') || req.url.includes('/api/auth/register');

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      if (isAuthForm) {
        return throwError(() => error);
      }

      const backendMessage = typeof error.error?.message === 'string' ? error.error.message : null;

      if (error.status === 0) {
        toastr.error('Impossible de joindre le serveur. Vérifiez que le backend est lancé.');
      } else if (error.status === 401) {
        authService.logout();
        toastr.warning('Session expirée. Veuillez vous reconnecter.');
      } else if (error.status >= 500) {
        toastr.error('Erreur serveur. Veuillez réessayer.');
      } else {
        toastr.error(backendMessage ?? (error.status === 403 ? 'Accès refusé.' : 'Requête invalide.'));
      }
      return throwError(() => error);
    })
  );
};
