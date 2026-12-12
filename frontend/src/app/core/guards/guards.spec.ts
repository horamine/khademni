import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRouteSnapshot, Route, Router, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';
import { Observable, firstValueFrom, isObservable } from 'rxjs';
import { authGuard } from './auth.guard';
import { roleGuard } from './role.guard';
import { examinerGuard } from './examiner.guard';
import { Role } from '../models/user.model';
import { routes } from '../../app.routes';
import { environment } from '../../../environments/environment';

type Result = boolean | UrlTree;

function signIn(role: Role | null, userId = 7): void {
  localStorage.clear();
  if (role) localStorage.setItem('auth', JSON.stringify({ token: 't', userId, email: 'x@x.tn', role, name: 'X' }));
  TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
}

function run(guard: (r: ActivatedRouteSnapshot, s: RouterStateSnapshot) => unknown): Result | Observable<Result> {
  return TestBed.runInInjectionContext(() =>
    guard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot)) as Result | Observable<Result>;
}

const url = (r: Result) => (r instanceof UrlTree ? TestBed.inject(Router).serializeUrl(r) : r);

/** The guards of a route path, e.g. "freelancer" > "selection/dossiers/:id". */
function guardsOf(path: string[]): unknown[] {
  let list: Route[] = routes[0].children!;
  const found: unknown[] = [];
  for (const p of path) {
    const route = list.find(r => r.path === p)!;
    expect(route).toBeTruthy();
    found.push(...(route.canActivate ?? []));
    list = route.children ?? [];
  }
  return found;
}

describe('Route guards', () => {
  afterEach(() => localStorage.clear());

  it('authGuard sends visitors to the login page', () => {
    signIn(null);
    expect(url(run(authGuard) as Result)).toBe('/login');
    TestBed.resetTestingModule();
    signIn(Role.FREELANCER);
    expect(run(authGuard)).toBe(true);
  });

  it('roleGuard lets only the given roles in', () => {
    signIn(Role.CLIENT);
    expect(url(run(roleGuard([Role.FREELANCER])) as Result)).toBe('/');
    expect(run(roleGuard([Role.CLIENT, Role.ADMIN]))).toBe(true);
  });

  describe('examinerGuard', () => {
    const member = (founder: boolean) => ({ userId: 7, memberNumber: 'KH-2026-0001', founder, admittedOn: '2026-12-12' });

    async function asFreelancer(response: object | null): Promise<Result> {
      signIn(Role.FREELANCER);
      const result = run(examinerGuard);
      expect(isObservable(result)).toBe(true);
      const value = firstValueFrom(result as Observable<Result>);
      const req = TestBed.inject(HttpTestingController).expectOne(`${environment.apiUrl}/api/selection/members/7`);
      if (response) req.flush(response); else req.flush({ code: 'MEMBERSHIP_NOT_FOUND' }, { status: 404, statusText: 'Not Found' });
      return value;
    }

    it('lets admins in', () => {
      signIn(Role.ADMIN);
      expect(run(examinerGuard)).toBe(true);
    });

    it('lets admitted members in', async () => {
      expect(await asFreelancer(member(false))).toBe(true);
    });

    it('sends founders and non-members back to their selection', async () => {
      expect(url(await asFreelancer(member(true)))).toBe('/freelancer/selection');
      TestBed.resetTestingModule();
      expect(url(await asFreelancer(null))).toBe('/freelancer/selection');
    });

    it('keeps companies out and visitors on the login page', () => {
      signIn(Role.CLIENT);
      expect(url(run(examinerGuard) as Result)).toBe('/');
      TestBed.resetTestingModule();
      signIn(null);
      expect(url(run(examinerGuard) as Result)).toBe('/login');
    });
  });

  describe('selection routes', () => {
    it('keep the dossier (link of the notifications) for signed-in freelancers', () => {
      const guards = guardsOf(['freelancer', 'selection/dossiers/:id']);
      expect(guards).toContain(authGuard);
      expect(guards.length).toBe(2);
    });

    it('keep the examiner space for examiners', () => {
      expect(guardsOf(['selection/examens'])).toEqual([authGuard, examinerGuard]);
    });

    it('leave the standard public', () => {
      expect(guardsOf(['standard'])).toEqual([]);
    });
  });
});
