import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { SelectionService } from '../services/selection.service';
import { Role } from '../models/user.model';

/**
 * Examiner space: admins, and members admitted by the selection (founders have no
 * métier, so they examine no one). Other freelancers go back to their selection.
 * The API still checks, dossier by dossier, who is assigned.
 */
export const examinerGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const role = auth.role();
  const userId = auth.userId();
  if (!role || !userId) return router.createUrlTree(['/login']);
  if (role === Role.ADMIN) return true;
  if (role !== Role.FREELANCER) return router.createUrlTree(['/']);
  return inject(SelectionService).loadMyMembership(userId).pipe(
    map(m => (m && !m.founder ? true : router.createUrlTree(['/freelancer/selection'])))
  );
};
