import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { TranslateService, provideTranslateService } from '@ngx-translate/core';
import { provideToastr } from 'ngx-toastr';
import fr from '../../../../public/assets/i18n/fr.json';
import ar from '../../../../public/assets/i18n/ar.json';
import { AccueilComponent } from './accueil';
import { ThemeService } from '../../core/services/theme.service';
import { Membership } from '../../core/models/profile.model';
import { Role } from '../../core/models/user.model';

type Tree = { [key: string]: string | Tree };

/** Every « key → text » of a translation file. */
function flatten(tree: Tree, prefix = ''): [string, string][] {
  return Object.entries(tree).flatMap(([k, v]) =>
    typeof v === 'string' ? [[prefix + k, v] as [string, string]] : flatten(v, `${prefix}${k}.`));
}

/** Written the same way in both languages. */
const PROPER_NOUNS = ['Khademni', 'khademni', 'GitHub', 'Behance', 'LinkedIn', 'DT'];

const arabic = new Map(flatten(ar as Tree));
/**
 * Pieces of French that must not be seen once the page is in Arabic: the literal parts
 * of every French text whose Arabic text differs (the {{params}} cut out).
 */
const french = flatten(fr as Tree)
  .filter(([key, text]) => arabic.get(key) !== text)
  .flatMap(([key, text]) => text.split(/\{\{[^}]*\}\}/).map(piece => [key, piece.trim()] as [string, string]))
  .filter(([, piece]) => piece.length >= 6 && !PROPER_NOUNS.includes(piece));

/** All the words a person (or a screen reader) gets from the page: text and labels. */
function readable(root: HTMLElement): string[] {
  const out: string[] = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const t = n.textContent!.trim();
    if (t) out.push(t);
  }
  root.querySelectorAll('*').forEach(e => {
    for (const a of ['aria-label', 'title', 'placeholder', 'alt']) {
      const v = e.getAttribute(a);
      if (v?.trim()) out.push(v.trim());
    }
  });
  return out;
}

function frenchLeft(root: HTMLElement): string[] {
  const texts = readable(root);
  return french.filter(([, piece]) => texts.some(t => t.includes(piece))).map(([key, piece]) => `${key}: ${piece}`);
}

const member: Membership = {
  userId: 7, memberNumber: 'KH-2026-0058', founder: false, admittedOn: '2026-12-04', promotion: { id: 2, name: 'Djerba' }
};

/**
 * /accueil opened in French, then switched with the العربية button, as in production.
 * A visitor, an admitted member, or a candidate (no membership yet).
 */
function switchedToArabic(who: 'visiteur' | 'membre' | 'candidat') {
  if (who !== 'visiteur') {
    localStorage.setItem('auth', JSON.stringify({
      token: 't', userId: 7, email: 'salma@example.test', role: Role.FREELANCER, name: 'Salma Ben Ali'
    }));
  }
  TestBed.configureTestingModule({
    imports: [AccueilComponent],
    providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([]), provideTranslateService(), provideToastr()]
  });
  const translate = TestBed.inject(TranslateService);
  translate.setTranslation('fr', fr);
  translate.setTranslation('ar', ar);
  translate.use('fr');
  const theme = TestBed.inject(ThemeService);
  theme.setLang('fr');
  const fixture = TestBed.createComponent(AccueilComponent);
  fixture.detectChanges();
  const http = TestBed.inject(HttpTestingController);
  if (who !== 'visiteur') {
    const call = http.expectOne(r => r.url.endsWith('/api/selection/members/7'));
    if (who === 'membre') call.flush(member); else call.flush({}, { status: 404, statusText: 'Not Found' });
  }
  // Nothing yet: empty feed, offers, missions, suggestions and messages
  for (const r of http.match(() => true)) {
    r.flush(r.request.url.endsWith('/api/feed') ? { items: [], hasMore: false } : []);
  }
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  expect(frenchLeft(el)).not.toEqual([]); // sanity: the page starts in French

  theme.toggleLang();
  TestBed.tick();
  fixture.detectChanges();
  return el;
}

describe('/accueil switched to Arabic', () => {
  afterEach(() => {
    localStorage.clear();
    document.documentElement.lang = 'fr';
    document.documentElement.dir = 'ltr';
  });

  for (const who of ['visiteur', 'membre', 'candidat'] as const) {
    it(`leaves no French on the page of a ${who}, labels of the gravures included`, () => {
      const el = switchedToArabic(who);
      expect(document.documentElement.dir).toBe('rtl');
      expect(frenchLeft(el)).toEqual([]);
    });
  }
});
