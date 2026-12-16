import { Role } from '../../core/models/user.model';
import { routes } from '../../app.routes';
import {
  actionDuRole, estActif, liensPrincipaux, navigationDuRole, sceneDeLaPage
} from './navigation';

/** Every page a role can reach from the navigation: entries and sub-pages. */
function pages(role: Role, examinateur = false): string[] {
  return navigationDuRole(role, { examinateur }).flatMap(g => g.liens)
    .flatMap(l => [l.route, ...(l.enfants ?? []).map(e => e.route)])
    .filter((r): r is string => !!r);
}

/** The pages of a role's area in app.routes (without :id), e.g. /client/contracts. */
function areaPages(prefix: string): string[] {
  const area = routes[0].children!.find(r => r.path === prefix)!;
  return area.children!
    .filter(r => r.path && !r.path.includes(':') && !r.redirectTo)
    .map(r => `/${prefix}/${r.path}`);
}

describe('Navigation of the frame', () => {
  it('keeps a way to every page of each area that existed before', () => {
    const freelancer = pages(Role.FREELANCER, true);
    for (const p of areaPages('freelancer')) expect(freelancer).toContain(p);
    expect(freelancer).toContain('/selection/examens');
    expect(freelancer).toContain('/messages');

    const client = pages(Role.CLIENT);
    // /client/projects/new is the same form as /client/create-project
    for (const p of areaPages('client').filter(p => p !== '/client/projects/new')) expect(client).toContain(p);

    const admin = pages(Role.ADMIN);
    for (const p of areaPages('admin')) expect(admin).toContain(p);
    expect(admin).toContain('/selection/examens');
  });

  it('shows « Examens » to the freelancers who examine, only', () => {
    expect(pages(Role.FREELANCER)).not.toContain('/selection/examens');
    expect(pages(Role.FREELANCER, true)).toContain('/selection/examens');
  });

  it('lights the entry of the page shown, its sub-pages and the pages under it', () => {
    const [missions] = navigationDuRole(Role.FREELANCER).flatMap(g => g.liens).filter(l => l.cle === 'KH.NAV.MISSIONS');
    expect(estActif(missions, '/freelancer/projects')).toBe(true);
    expect(estActif(missions, '/freelancer/applications')).toBe(true);
    expect(estActif(missions, '/freelancer/projectsx')).toBe(false);

    const talents = navigationDuRole(Role.CLIENT).flatMap(g => g.liens).find(l => l.cle === 'KH.NAV.TALENTS')!;
    expect(estActif(talents, '/freelancers/12')).toBe(true);

    const reseau = navigationDuRole(Role.FREELANCER).flatMap(g => g.liens).find(l => l.cle === 'KH.NAV.NETWORK')!;
    expect(reseau.fragment).toBe('a-suivre');
    expect(estActif(reseau, '/accueil')).toBe(false);
  });

  it('puts the first five pages in the bottom bar of the phone', () => {
    expect(liensPrincipaux(navigationDuRole(Role.CLIENT)).map(l => l.cle)).toEqual([
      'KH.NAV.HOME', 'KH.NAV.TALENTS', 'KH.NAV.MESSAGES', 'KH.NAV.DASHBOARD', 'KH.NAV.MY_MISSIONS'
    ]);
    expect(liensPrincipaux(navigationDuRole(Role.ADMIN)).map(l => l.cle)).toEqual([
      'KH.NAV.HOME', 'KH.NAV.MESSAGES', 'KH.NAV.OVERVIEW', 'KH.NAV.SELECTION', 'KH.NAV.USERS'
    ]);
    expect(navigationDuRole(null)).toEqual([]);
  });

  it('chooses the scene and the main button of the space', () => {
    expect(sceneDeLaPage(Role.FREELANCER, '/accueil')).toBe('fil');
    expect(sceneDeLaPage(Role.FREELANCER, '/messages')).toBe('freelance');
    expect(sceneDeLaPage(Role.CLIENT, '/client/dashboard')).toBe('entreprise');
    expect(sceneDeLaPage(Role.ADMIN, '/admin/users')).toBe('admin');
    expect(actionDuRole(Role.FREELANCER)).toEqual({ cle: 'KH.TOP.PUBLISH', icone: 'sail', route: '/accueil', fragment: 'publier' });
    expect(actionDuRole(Role.CLIENT)!.route).toBe('/client/create-project');
    expect(actionDuRole(Role.ADMIN)!.route).toBe('/admin/selection');
  });
});
