/**
 * The start checklist at the top of the dashboards: steps in order, each one unlocking
 * the next. A step is done when its fact is true; the first step not done is the current
 * one, and every step after it that is not done yet stays locked.
 */

/** A freelancer profile becomes public, and the portfolio step is done, from this percent. */
export const PORTFOLIO_THRESHOLD = 80;

export type StepState = 'done' | 'current' | 'locked';

export interface StepDefinition {
  /** Labels: CHECKLIST.STEPS.<id>.TITLE and .TEXT */
  id: string;
  icon: string;
  route: string;
  done: boolean;
}

export interface ChecklistStep extends StepDefinition {
  state: StepState;
}

export function withStates(steps: StepDefinition[]): ChecklistStep[] {
  const current = steps.findIndex(s => !s.done);
  return steps.map((s, i) => ({
    ...s,
    state: s.done ? 'done' : i === current ? 'current' : 'locked'
  }));
}

export interface FreelancerFacts {
  portfolioPercent: number;
  /** A dossier was submitted (whatever became of it), or the freelancer is already a member. */
  dossierSubmitted: boolean;
  /** Admitted (or founder): the application has been followed through. */
  member: boolean;
  /** At least one contract that started (active or completed). */
  firstMission: boolean;
}

/** Portfolio → dossier → follow the application → first mission. */
export function freelancerChecklist(f: FreelancerFacts): ChecklistStep[] {
  return withStates([
    { id: 'PORTFOLIO', icon: 'collections', route: '/freelancer/portfolio', done: f.portfolioPercent >= PORTFOLIO_THRESHOLD },
    { id: 'DOSSIER', icon: 'assignment', route: '/freelancer/selection', done: f.dossierSubmitted || f.member },
    { id: 'FOLLOW', icon: 'track_changes', route: '/freelancer/selection', done: f.member },
    { id: 'MISSION', icon: 'flag', route: '/freelancer/projects', done: f.firstMission }
  ]);
}

export interface ClientFacts {
  hasProject: boolean;
  /** Its most recent project: the shortlist is on its page. */
  firstProjectId?: number | null;
  /** Saw the members suggested for one of its projects. */
  shortlistSeen: boolean;
  hasInvitation: boolean;
  hasContract: boolean;
}

/** The progress key set when the company has looked at the shortlist of a project. */
export const SHORTLIST_SEEN_KEY = 'checklist.shortlist';

/** Describe the need → see the shortlist → invite → contract. */
export function clientChecklist(f: ClientFacts): ChecklistStep[] {
  return withStates([
    { id: 'NEED', icon: 'edit_note', route: '/client/create-project', done: f.hasProject },
    // Inviting someone means the shortlist was seen, even before this step existed
    { id: 'SHORTLIST', icon: 'groups', route: f.firstProjectId ? `/client/projects/${f.firstProjectId}` : '/client/projects', done: f.shortlistSeen || f.hasInvitation },
    { id: 'INVITE', icon: 'mail', route: '/client/freelancers', done: f.hasInvitation },
    { id: 'CONTRACT', icon: 'handshake', route: '/client/contracts', done: f.hasContract }
  ]);
}
