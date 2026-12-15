import fr from '../../../../../public/assets/i18n/fr.json';
import ar from '../../../../../public/assets/i18n/ar.json';
import { PHARE_SENTENCES, PhareStage, dayOfYear, phareAction, phareWord } from './phare';

const STAGES: PhareStage[] = ['RIVAGE', 'PHARE', 'ILE', 'ENTREPRISE'];

function lookup(dict: unknown, key: string): unknown {
  return key.split('.').reduce<unknown>((node, part) => (node as Record<string, unknown> | undefined)?.[part], dict);
}

describe('le mot du phare', () => {
  it('picks a sentence of the stage, the same all day, another the next day', () => {
    const morning = new Date('2026-12-15T07:00:00+01:00');
    const evening = new Date('2026-12-15T23:30:00+01:00');
    const tomorrow = new Date('2026-12-16T08:00:00+01:00');
    expect(phareWord('RIVAGE', morning).sentence).toBe(phareWord('RIVAGE', evening).sentence);
    expect(phareWord('RIVAGE', tomorrow).sentence).not.toBe(phareWord('RIVAGE', morning).sentence);
    expect(phareWord('PHARE', morning).sentence).toMatch(/^ESCALES\.PHARE\.PHARE\.S[1-5]$/);
  });

  it('goes through every sentence of a stage', () => {
    const seen = new Set<string>();
    for (let d = 0; d < PHARE_SENTENCES; d++) {
      seen.add(phareWord('ILE', new Date(Date.UTC(2026, 0, 10 + d, 12))).sentence);
    }
    expect(seen.size).toBe(PHARE_SENTENCES);
  });

  it('counts the day in Tunis, not in the zone of the browser', () => {
    // 23:30 UTC on 31 December is already 1 January in Tunis
    expect(dayOfYear(new Date('2026-12-31T23:30:00Z'))).toBe(0);
  });

  it('points each stage to the next useful thing', () => {
    expect(phareAction('RIVAGE').route).toEqual(['/freelancer/portfolio']);
    expect(phareAction('PHARE').route).toEqual(['/freelancer/selection']);
    expect(phareAction('ILE').route).toEqual(['/freelancer/projects']);
  });

  it('points a company to its contract, else its open project, else a new mission', () => {
    expect(phareAction('ENTREPRISE', { contractInProgress: true, openProjectId: 7 }).route).toEqual(['/client/contracts']);
    expect(phareAction('ENTREPRISE', { contractInProgress: false, openProjectId: 7 }).route).toEqual(['/client/projects', 7]);
    expect(phareAction('ENTREPRISE', { contractInProgress: false, openProjectId: null }).route).toEqual(['/client/create-project']);
  });

  it('has every sentence and button in French and Arabic, without any figure', () => {
    for (const stage of STAGES) {
      const keys = [
        ...Array.from({ length: PHARE_SENTENCES }, (_, i) => `ESCALES.PHARE.${stage}.S${i + 1}`),
        phareAction(stage).label
      ];
      for (const key of keys) {
        for (const dict of [fr, ar]) {
          const text = lookup(dict, key);
          expect(typeof text, key).toBe('string');
          // Sincere, never commercial: no digit (latin or arabic-indic) in the word of the lighthouse
          expect(text as string, key).not.toMatch(/[0-9٠-٩۰-۹%]/);
        }
      }
    }
  });
});
