import fr from '../../public/assets/i18n/fr.json';
import ar from '../../public/assets/i18n/ar.json';

type Tree = { [key: string]: string | Tree };

function flatten(tree: Tree, prefix = ''): Map<string, string> {
  const out = new Map<string, string>();
  for (const [k, v] of Object.entries(tree)) {
    if (typeof v === 'string') out.set(prefix + k, v);
    else flatten(v, `${prefix}${k}.`).forEach((text, key) => out.set(key, text));
  }
  return out;
}

/** Written the same way in French and in Arabic. */
const PROPER_NOUNS = ['Khademni', 'khademni', 'DT', 'GitHub', 'Behance', 'LinkedIn', 'YouTube', 'youtube'];

/** What is left of a text once its {{params}}, addresses and proper nouns are taken out. */
function words(text: string): string {
  let rest = text.replace(/\{\{[^}]*\}\}/g, ' ').replace(/https?:\/\/\S*/g, ' ');
  for (const noun of PROPER_NOUNS) rest = rest.split(noun).join(' ');
  return rest;
}

describe('translations', () => {
  const frKeys = flatten(fr as Tree);
  const arKeys = flatten(ar as Tree);

  it('has every French key in Arabic', () => {
    expect([...frKeys.keys()].filter(k => !arKeys.has(k))).toEqual([]);
  });

  it('has no Arabic key that French does not have', () => {
    expect([...arKeys.keys()].filter(k => !frKeys.has(k))).toEqual([]);
  });

  it('translates every text: no Arabic value left equal to the French one, proper nouns aside', () => {
    const copied = [...frKeys]
      .filter(([key, text]) => arKeys.get(key) === text && /[A-Za-zÀ-ÿ]/.test(words(text)))
      .map(([key, text]) => `${key}: ${text}`);
    expect(copied).toEqual([]);
  });

  it('keeps the same {{params}} in both languages', () => {
    const params = (t: string) => (t.match(/\{\{\s*\w+\s*\}\}/g) ?? []).map(p => p.replace(/\s/g, '')).sort().join();
    const differ = [...frKeys]
      .filter(([key, text]) => arKeys.has(key) && params(text) !== params(arKeys.get(key)!))
      .map(([key]) => key);
    expect(differ).toEqual([]);
  });
});
