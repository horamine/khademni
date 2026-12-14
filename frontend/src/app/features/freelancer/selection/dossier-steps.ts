import { Criterion, Dossier, DossierItem, DossierStatus, MAX_TEXT_PROOF, ProofType, Verdict } from '../../../core/models/selection.model';

/** Longest link the API keeps. */
export const MAX_URL = 500;

/**
 * Steps of the dossier: the métier (and the optional referral code), one step per
 * criterion of the standard, then the deposit.
 */
export type WizardStep =
  | { kind: 'TRADE' }
  | { kind: 'CRITERION'; criterion: Criterion; number: number }
  | { kind: 'SUBMIT' };

export function wizardSteps(dossier: Dossier): WizardStep[] {
  return [
    { kind: 'TRADE' },
    ...dossier.items.map((item, i) => ({ kind: 'CRITERION' as const, criterion: item.criterion, number: i + 1 })),
    { kind: 'SUBMIT' }
  ];
}

/** Ids of the criteria that already have their proof. */
export function filledIds(dossier: Dossier): number[] {
  return dossier.items.filter(i => !!i.proof).map(i => i.criterion.id);
}

/** Proofs given, out of the criteria of the standard. */
export function progress(dossier: Dossier): { done: number; total: number; percent: number } {
  const total = dossier.items.length;
  const done = filledIds(dossier).length;
  return { done, total, percent: total === 0 ? 0 : Math.round((done * 100) / total) };
}

/** First step to show when the dossier opens: the first criterion without proof, else the deposit. */
export function firstOpenStep(dossier: Dossier): number {
  const steps = wizardSteps(dossier);
  if (filledIds(dossier).length === 0) return 0;
  const missing = steps.findIndex(s => s.kind === 'CRITERION' && !dossier.items.find(i => i.criterion.id === s.criterion.id)?.proof);
  return missing >= 0 ? missing : steps.length - 1;
}

export type ProofProblem = 'EMPTY' | 'URL' | 'TOO_LONG' | null;

/**
 * What is wrong with a typed proof, with the rules of the API: an http(s) address
 * for a link or a video, a text of 4000 characters at most. Files are uploaded apart.
 */
export function proofProblem(type: ProofType, raw: string | null | undefined): ProofProblem {
  const value = (raw ?? '').trim();
  if (!value) return 'EMPTY';
  if (type === 'TEXT') return value.length > MAX_TEXT_PROOF ? 'TOO_LONG' : null;
  if (type === 'LINK' || type === 'VIDEO') {
    if (value.length > MAX_URL) return 'TOO_LONG';
    try {
      const url = new URL(value);
      return (url.protocol === 'http:' || url.protocol === 'https:') && !!url.hostname ? null : 'URL';
    } catch {
      return 'URL';
    }
  }
  return null;
}

/** The dossier can be deposited: a draft with a proof for every criterion. */
export function canSubmit(dossier: Dossier): boolean {
  return dossier.status === 'BROUILLON' && dossier.items.length > 0 && dossier.items.every(i => !!i.proof);
}

/**
 * What the examiners said on a criterion, all together: ATTEINT when every one of them
 * says so, PAS_ENCORE when one of them does not, null without feedback.
 */
export function criterionVerdict(item: DossierItem): Verdict | null {
  const feedback = item.feedback ?? [];
  if (feedback.length === 0) return null;
  return feedback.every(f => f.verdict === 'ATTEINT') ? 'ATTEINT' : 'PAS_ENCORE';
}

/** Where the dossier stands on the way Déposé -> En examen -> Décision (0, 1 or 2; -1 for a draft). */
export function trackingStage(status: DossierStatus): number {
  switch (status) {
    case 'BROUILLON': return -1;
    case 'DEPOSE': return 0;
    case 'EN_EXAMEN': return 1;
    default: return 2;
  }
}

/** The examiners' comments on a criterion, each written text once. */
export function feedbackComments(item: DossierItem): string[] {
  const seen = new Set<string>();
  for (const f of item.feedback ?? []) {
    const c = f.comment?.trim();
    if (c) seen.add(c);
  }
  return [...seen];
}
