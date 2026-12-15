/**
 * The bubble tours: on the first visit of each key page, bubbles point at elements
 * of the page ([data-guide="<target>"]) with a short text, one after the other.
 * Texts: GUIDE.<TOUR>.<TARGET>. A step whose element is not on the page is skipped.
 */
export interface TourStep {
  target: string;
}

export interface Tour {
  /** Stored as "tour.<id>" once seen or skipped. */
  id: string;
  /** Path of the page, ":id" standing for a number. */
  path: string;
  steps: TourStep[];
}

export const TOURS: Tour[] = [
  { id: 'freelancer-dashboard', path: '/freelancer/dashboard',
    steps: [{ target: 'quick-actions' }, { target: 'checklist' }, { target: 'chart' }, { target: 'help' }] },
  { id: 'portfolio', path: '/freelancer/portfolio',
    steps: [{ target: 'completion' }, { target: 'realisations' }, { target: 'public-link' }] },
  { id: 'selection', path: '/freelancer/selection',
    steps: [{ target: 'selection-trade' }, { target: 'selection-standard' }] },
  { id: 'freelancer-projects', path: '/freelancer/projects',
    steps: [{ target: 'project-list' }] },
  { id: 'client-dashboard', path: '/client/dashboard',
    steps: [{ target: 'quick-actions' }, { target: 'checklist' }, { target: 'chart' }, { target: 'help' }] },
  { id: 'client-project', path: '/client/projects/:id',
    steps: [{ target: 'shortlist' }, { target: 'applications' }] },
  { id: 'client-freelancers', path: '/client/freelancers',
    steps: [{ target: 'freelancer-filters' }] }
];

export function tourKey(tour: Tour): string {
  return `tour.${tour.id}`;
}

/** The tour of a page, from its path (without query nor fragment). */
export function tourFor(path: string): Tour | null {
  const clean = path.split(/[?#]/)[0].replace(/\/+$/, '') || '/';
  return TOURS.find(t => new RegExp('^' + t.path.replace(':id', '\\d+') + '$').test(clean)) ?? null;
}
