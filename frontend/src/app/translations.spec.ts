import fr from '../../public/assets/i18n/fr.json';
import ar from '../../public/assets/i18n/ar.json';

type Tree = { [key: string]: string | Tree };

/** Every key of a translation file, as "SECTION.SUB.KEY", with its text. */
function flatten(tree: Tree, prefix = ''): Map<string, string> {
  const result = new Map<string, string>();
  for (const [key, value] of Object.entries(tree)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === 'string') {
      result.set(path, value);
    } else {
      flatten(value, path).forEach((text, k) => result.set(k, text));
    }
  }
  return result;
}

/** Interpolation parameters used by a text, e.g. {{count}}. */
function params(text: string): string[] {
  return [...text.matchAll(/\{\{\s*(\w+)\s*\}\}/g)].map(m => m[1]).sort();
}

describe('Translation files', () => {
  const french = flatten(fr as Tree);
  const arabic = flatten(ar as Tree);

  it('fr.json and ar.json have exactly the same keys', () => {
    const missingInArabic = [...french.keys()].filter(k => !arabic.has(k));
    const missingInFrench = [...arabic.keys()].filter(k => !french.has(k));
    expect(missingInArabic).toEqual([]);
    expect(missingInFrench).toEqual([]);
  });

  it('every text is filled in', () => {
    const empty = [...french, ...arabic].filter(([, text]) => !text.trim()).map(([key]) => key);
    expect(empty).toEqual([]);
  });

  it('both languages use the same {{parameters}}', () => {
    const mismatched = [...french.keys()]
      .filter(k => arabic.has(k))
      .filter(k => params(french.get(k)!).join() !== params(arabic.get(k)!).join());
    expect(mismatched).toEqual([]);
  });
});
