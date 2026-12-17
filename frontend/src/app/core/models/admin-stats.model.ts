/** GET /api/admin/stats: the live admin dashboard (see AdminStats in user-service). */
export type StatsPeriod = '7j' | '30j' | '6m';

export const STATS_PERIODS: StatsPeriod[] = ['7j', '30j', '6m'];

export interface StatsTiles {
  /** Null when project-service did not answer. */
  connectedNow: number | null;
  freelancersToday: number;
  companiesToday: number;
  admittedMembers: number;
  dossiersToExamine: number;
  dossiersOver48h: number;
  openProjects: number | null;
  contractsInProgress: number | null;
  /** Dinars set aside on the contracts in progress, paid at delivery; null when project-service did not answer. */
  protectedAmount: number | null;
}

export interface SignupDay {
  date: string;
  freelancers: number;
  companies: number;
}

export interface Funnel {
  signedUp: number;
  dossierStarted: number;
  deposited: number;
  admitted: number;
}

export interface TradeProjects {
  code: string | null;
  nameFr: string | null;
  nameAr: string | null;
  count: number;
}

export type StatsEventType =
  | 'SIGNUP_FREELANCER' | 'SIGNUP_COMPANY' | 'DOSSIER_DEPOSITED' | 'MEMBER_ADMITTED'
  | 'POST_REPORTED' | 'PROJECT_PUBLISHED' | 'CONTRACT_PROPOSED';

export interface StatsEvent {
  type: StatsEventType;
  at: string;
  name: string | null;
  detail: string | null;
  detailAr: string | null;
  link: string | null;
}

export interface LateDossier {
  dossierId: number;
  candidate: string | null;
  status: string;
  submittedAt: string;
}

export interface LateExamination {
  dossierId: number;
  examiner: string | null;
  candidate: string | null;
  assignedAt: string;
}

export interface ReportedPost {
  postId: number;
  author: string | null;
  excerpt: string;
  reports: number;
  lastReportAt: string | null;
}

export interface AdminStats {
  periode: StatsPeriod;
  generatedAt: string;
  projectsAvailable: boolean;
  tiles: StatsTiles;
  signups: SignupDay[];
  funnel: Funnel;
  projectsByTrade: TradeProjects[];
  events: StatsEvent[];
  alerts: {
    lateDossiers: LateDossier[];
    lateExaminations: LateExamination[];
    reportedPosts: ReportedPost[];
  };
}
