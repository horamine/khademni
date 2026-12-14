import { canSubmit, criterionVerdict, filledIds, firstOpenStep, progress, proofProblem, trackingStage, wizardSteps } from './dossier-steps';
import { draft } from './selection-fixtures';

describe('Dossier steps', () => {
  it('has the métier, one step per criterion in order, then the deposit', () => {
    const steps = wizardSteps(draft());
    expect(steps.map(s => s.kind)).toEqual(['TRADE', 'CRITERION', 'CRITERION', 'CRITERION', 'CRITERION', 'SUBMIT']);
    expect(steps.filter(s => s.kind === 'CRITERION').map(s => s.kind === 'CRITERION' && s.criterion.id))
      .toEqual([11, 12, 13, 14]);
    expect(steps[1].kind === 'CRITERION' && steps[1].number).toBe(1);
  });

  it('counts the proofs given', () => {
    expect(progress(draft(0))).toEqual({ done: 0, total: 4, percent: 0 });
    expect(progress(draft(1))).toEqual({ done: 1, total: 4, percent: 25 });
    expect(progress(draft(4))).toEqual({ done: 4, total: 4, percent: 100 });
    expect(filledIds(draft(2))).toEqual([11, 12]);
  });

  it('opens a new dossier on the métier, a started one on the first criterion without proof', () => {
    expect(firstOpenStep(draft(0))).toBe(0);
    expect(firstOpenStep(draft(2))).toBe(3);
    expect(firstOpenStep(draft(4))).toBe(5);
  });

  it('lets a draft be deposited only when every criterion has its proof', () => {
    expect(canSubmit(draft(3))).toBe(false);
    expect(canSubmit(draft(4))).toBe(true);
    expect(canSubmit(draft(4, { status: 'DEPOSE' }))).toBe(false);
  });

  describe('proof rules (the same as the API)', () => {
    it('wants an http(s) address for a link or a video', () => {
      expect(proofProblem('LINK', 'https://github.com/yasmine')).toBeNull();
      expect(proofProblem('VIDEO', 'http://vimeo.com/42')).toBeNull();
      expect(proofProblem('LINK', 'github.com/yasmine')).toBe('URL');
      expect(proofProblem('VIDEO', 'javascript:alert(1)')).toBe('URL');
      expect(proofProblem('LINK', 'https://x.tn/' + 'a'.repeat(500))).toBe('TOO_LONG');
    });

    it('wants a text of 4000 characters at most', () => {
      expect(proofProblem('TEXT', 'Un problème, une solution.')).toBeNull();
      expect(proofProblem('TEXT', 'a'.repeat(4001))).toBe('TOO_LONG');
    });

    it('treats blanks as no proof', () => {
      expect(proofProblem('TEXT', '   ')).toBe('EMPTY');
      expect(proofProblem('LINK', null)).toBe('EMPTY');
    });
  });

  it('places the dossier on the way Déposé → En examen → Décision', () => {
    expect(trackingStage('BROUILLON')).toBe(-1);
    expect(trackingStage('DEPOSE')).toBe(0);
    expect(trackingStage('EN_EXAMEN')).toBe(1);
    expect(trackingStage('ADMIS')).toBe(2);
    expect(trackingStage('PAS_ENCORE')).toBe(2);
  });

  it('sums up the examiners on a criterion: reached only when both say so', () => {
    const c = draft().items[0];
    expect(criterionVerdict(c)).toBeNull();
    expect(criterionVerdict({ ...c, feedback: [{ verdict: 'ATTEINT' }, { verdict: 'ATTEINT' }] })).toBe('ATTEINT');
    expect(criterionVerdict({ ...c, feedback: [{ verdict: 'ATTEINT' }, { verdict: 'PAS_ENCORE', comment: 'Ajoute un projet en équipe.' }] }))
      .toBe('PAS_ENCORE');
  });
});

describe('feedbackComments', () => {
  it('keeps each written comment once', async () => {
    const { feedbackComments } = await import('./dossier-steps');
    const it = { criterion: {} as never, feedback: [
      { verdict: 'PAS_ENCORE' as const, comment: 'Filme sur un vrai mobile.' },
      { verdict: 'PAS_ENCORE' as const, comment: ' Filme sur un vrai mobile. ' },
      { verdict: 'ATTEINT' as const }
    ] };
    expect(feedbackComments(it)).toEqual(['Filme sur un vrai mobile.']);
  });
});
