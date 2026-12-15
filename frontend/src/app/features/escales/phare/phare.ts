/**
 * « Le mot du phare »: one sentence at the top of the feed, written by hand, which changes
 * with the stage of the journey and points to the next useful thing, with a button.
 * Pure functions: the stage comes from the API, the company context from project-service.
 */

export type PhareStage = 'RIVAGE' | 'PHARE' | 'ILE' | 'ENTREPRISE';

/** Sentences per stage: ESCALES.PHARE.<STAGE>.S1 … S5 in fr.json and ar.json. */
export const PHARE_SENTENCES = 5;

/** What a company has going on, for the button of its word. */
export interface CompanyContext {
  /** A contract waiting or in progress. */
  contractInProgress: boolean;
  /** An open project (the most recent), if any. */
  openProjectId: number | null;
}

export interface PhareAction {
  /** Translation key of the button. */
  label: string;
  route: (string | number)[];
}

export interface PhareWord {
  stage: PhareStage;
  /** Translation key of the sentence. */
  sentence: string;
  action: PhareAction;
}

/** Day of the year in Tunis: the sentence changes each day, and stays the same all day. */
export function dayOfYear(date: Date): number {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Tunis', year: 'numeric', month: '2-digit', day: '2-digit' })
    .format(date).split('-').map(Number);
  const start = Date.UTC(parts[0], 0, 1);
  return Math.round((Date.UTC(parts[0], parts[1] - 1, parts[2]) - start) / 86_400_000);
}

export function phareAction(stage: PhareStage, company?: CompanyContext | null): PhareAction {
  switch (stage) {
    case 'RIVAGE':
      return { label: 'ESCALES.PHARE.RIVAGE.ACTION', route: ['/freelancer/portfolio'] };
    case 'PHARE':
      return { label: 'ESCALES.PHARE.PHARE.ACTION', route: ['/freelancer/selection'] };
    case 'ILE':
      return { label: 'ESCALES.PHARE.ILE.ACTION', route: ['/freelancer/projects'] };
    case 'ENTREPRISE':
      if (company?.contractInProgress) return { label: 'ESCALES.PHARE.ENTREPRISE.ACTION_CONTRACT', route: ['/client/contracts'] };
      if (company?.openProjectId) {
        return { label: 'ESCALES.PHARE.ENTREPRISE.ACTION_PROJECT', route: ['/client/projects', company.openProjectId] };
      }
      return { label: 'ESCALES.PHARE.ENTREPRISE.ACTION_PUBLISH', route: ['/client/create-project'] };
  }
}

export function phareWord(stage: PhareStage, date: Date, company?: CompanyContext | null): PhareWord {
  const n = (dayOfYear(date) % PHARE_SENTENCES) + 1;
  return { stage, sentence: `ESCALES.PHARE.${stage}.S${n}`, action: phareAction(stage, company) };
}
