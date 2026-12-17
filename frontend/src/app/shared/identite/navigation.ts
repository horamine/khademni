import { Role } from '../../core/models/user.model';
import { IconeNom } from '../gravure/icone';
import { SceneType } from './scene';

/** A page that has no entry of its own: shown under its entry while one is on it. */
export interface SousLien {
  cle: string;
  route: string;
}

/** An entry of the sidebar (or a button, for « Paramètres », which opens a menu). */
export interface LienNav {
  cle: string;
  icone: IconeNom;
  /** Absent for the settings menu. */
  route?: string;
  fragment?: string;
  /** Other paths that belong to this entry (its pages without an entry). */
  aussi?: string[];
  enfants?: SousLien[];
  /** The unread messages count goes on this entry. */
  messages?: boolean;
  /** Opens the settings menu instead of a page. */
  menu?: true;
}

export interface GroupeNav {
  /** Translation key of the small group title, none for the first group. */
  titre?: string;
  liens: LienNav[];
}

const ACCUEIL: LienNav = { cle: 'KH.NAV.HOME', icone: 'sail', route: '/accueil' };
const MESSAGES: LienNav = { cle: 'KH.NAV.MESSAGES', icone: 'message', route: '/messages', messages: true };
const PARAMETRES: LienNav = { cle: 'KH.NAV.SETTINGS', icone: 'gear', menu: true };
const EXAMENS: SousLien = { cle: 'SIDEBAR.EXAMINATIONS', route: '/selection/examens' };

/**
 * The navigation of each role (docs/design/DESIGN.md, « Identité renforcée »). Every page that existed
 * keeps a way in: under its entry, as a sub-link.
 */
export function navigationDuRole(role: Role | null | undefined, options: { examinateur?: boolean } = {}): GroupeNav[] {
  switch (role) {
    case Role.FREELANCER:
      return [
        {
          liens: [
            ACCUEIL,
            {
              cle: 'KH.NAV.MISSIONS', icone: 'island', route: '/freelancer/projects',
              enfants: [
                { cle: 'SIDEBAR.MY_APPLICATIONS', route: '/freelancer/applications' },
                { cle: 'SIDEBAR.MY_INVITATIONS', route: '/freelancer/invitations' }
              ]
            },
            MESSAGES
          ]
        },
        {
          titre: 'KH.GROUP.ACTIVITY',
          liens: [
            {
              cle: 'KH.NAV.MY_SPACE', icone: 'card', route: '/freelancer/dashboard',
              enfants: [
                { cle: 'SIDEBAR.MY_CONTRACTS', route: '/freelancer/contracts' },
                { cle: 'SIDEBAR.SELECTION', route: '/freelancer/selection' },
                ...(options.examinateur ? [EXAMENS] : [])
              ]
            },
            { cle: 'KH.NAV.PORTFOLIO', icone: 'seal', route: '/freelancer/portfolio' },
            // The people to follow, on the home page (the « Abonnements » tab comes with the spaces)
            { cle: 'KH.NAV.NETWORK', icone: 'people', route: '/accueil', fragment: 'a-suivre' }
          ]
        },
        { titre: 'KH.GROUP.ACCOUNT', liens: [PARAMETRES] }
      ];
    case Role.CLIENT:
      return [
        {
          liens: [
            ACCUEIL,
            { cle: 'KH.NAV.TALENTS', icone: 'search', route: '/client/freelancers', aussi: ['/freelancers'] },
            MESSAGES
          ]
        },
        {
          titre: 'KH.GROUP.COMPANY',
          liens: [
            { cle: 'KH.NAV.DASHBOARD', icone: 'card', route: '/client/dashboard' },
            {
              cle: 'KH.NAV.MY_MISSIONS', icone: 'island', route: '/client/projects',
              enfants: [{ cle: 'SIDEBAR.NEW_PROJECT', route: '/client/create-project' }]
            },
            { cle: 'KH.NAV.PAYMENTS', icone: 'shield', route: '/client/contracts' }
          ]
        },
        { titre: 'KH.GROUP.ACCOUNT', liens: [PARAMETRES] }
      ];
    case Role.ADMIN:
      return [
        { liens: [ACCUEIL, MESSAGES] },
        {
          titre: 'KH.GROUP.ADMIN',
          liens: [
            {
              cle: 'KH.NAV.OVERVIEW', icone: 'lighthouse', route: '/admin/tableau-de-bord',
              enfants: [{ cle: 'KH.NAV.STATISTICS', route: '/admin/dashboard' }]
            },
            { cle: 'KH.NAV.SELECTION', icone: 'seal', route: '/admin/selection', enfants: [EXAMENS] },
            { cle: 'KH.NAV.USERS', icone: 'people', route: '/admin/users' },
            { cle: 'KH.NAV.UNE', icone: 'sail', route: '/admin/une' },
            {
              cle: 'KH.NAV.MODERATION', icone: 'shield', route: '/admin/projects',
              enfants: [
                { cle: 'SIDEBAR.PROJECTS', route: '/admin/projects' },
                { cle: 'SIDEBAR.APPLICATIONS', route: '/admin/applications' },
                { cle: 'SIDEBAR.CONTRACTS', route: '/admin/contracts' }
              ]
            }
          ]
        },
        { titre: 'KH.GROUP.ACCOUNT', liens: [PARAMETRES] }
      ];
    default:
      return [];
  }
}

/** Same page, or a page under it (/client/projects/12). */
function sous(path: string, route: string): boolean {
  return path === route || path.startsWith(route + '/');
}

/** The entry of the page shown: its own route, one of its sub-links or of its other paths. */
export function estActif(lien: LienNav, path: string): boolean {
  if (!lien.route || lien.fragment) return false;
  return sous(path, lien.route)
    || (lien.enfants ?? []).some(e => sous(path, e.route))
    || (lien.aussi ?? []).some(r => sous(path, r));
}

/** The five links of the bottom bar on a phone: the first five pages of the navigation. */
export function liensPrincipaux(groupes: GroupeNav[]): LienNav[] {
  return groupes.flatMap(g => g.liens).filter(l => !!l.route && !l.fragment).slice(0, 5);
}

/** The scene at the top of the page: the crossing on the home page, the space of the role elsewhere. */
export function sceneDeLaPage(role: Role | null | undefined, path: string): SceneType {
  if (sous(path, '/accueil')) return 'fil';
  if (role === Role.CLIENT) return 'entreprise';
  if (role === Role.ADMIN) return 'admin';
  return role === Role.FREELANCER ? 'freelance' : 'fil';
}

/** The main button of the top bar, by role. */
export interface ActionPrincipale { cle: string; icone: IconeNom; route: string; fragment?: string; }

export function actionDuRole(role: Role | null | undefined): ActionPrincipale | null {
  switch (role) {
    case Role.FREELANCER: return { cle: 'KH.TOP.PUBLISH', icone: 'sail', route: '/accueil', fragment: 'publier' };
    case Role.CLIENT: return { cle: 'KH.TOP.PUBLISH_MISSION', icone: 'island', route: '/client/create-project' };
    case Role.ADMIN: return { cle: 'KH.TOP.REVIEW', icone: 'seal', route: '/admin/selection' };
    default: return null;
  }
}
