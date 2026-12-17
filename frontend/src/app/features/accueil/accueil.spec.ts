import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { TranslateService, provideTranslateService } from '@ngx-translate/core';
import fr from '../../../../public/assets/i18n/fr.json';
import { provideToastr } from 'ngx-toastr';
import { AccueilComponent } from './accueil';
import { candidacyStep } from './candidacy';
import { isToday, otherName } from './messages-dock';
import { OfferCardComponent } from './offer-card';
import { PostCardComponent } from './post-card';
import { Author, FeedPost, Offer } from '../../core/models/social.model';
import { Conversation } from '../../core/models/messaging.model';
import { Dossier } from '../../core/models/selection.model';
import { Membership } from '../../core/models/profile.model';
import { Role } from '../../core/models/user.model';
import { environment } from '../../../environments/environment';

const api = environment.apiUrl;

const yasmine: Author = {
  id: 3, name: 'Yasmine Trabelsi', role: Role.FREELANCER, headline: 'Développeuse front-end', city: 'SFAX',
  photoUrl: null, memberSince: '2026-03-10', founder: false
};

const post: FeedPost = {
  id: 7, author: yasmine, content: 'Mission terminée pour Zitouna Oils.', createdAt: '2026-12-15T10:00:00',
  liked: false, following: false, mine: false, comments: [], moreComments: false
};

const offer: Offer = {
  id: 1, title: 'Je crée ton site vitrine bilingue', priceFrom: 4800, trade: null, freelancer: yasmine,
  level: 'CONFIRMED', ratingAverage: 4.9, ratingCount: 23, imageUrl: null, createdAt: '2026-12-01T10:00:00', mine: false
};

/** Name of the first engraved icon inside an element. */
function icon(root: HTMLElement, selector?: string): string | null {
  const host = (selector ? root.querySelector(selector) : root)?.querySelector('kh-icone') as HTMLElement | null;
  return host?.dataset['nom'] ?? null;
}

function providers() {
  return [provideHttpClient(), provideHttpClientTesting(), provideRouter([]), provideTranslateService(), provideToastr()];
}

describe('candidacyStep', () => {
  const dossier = (status: Dossier['status']) => ({ id: 4, status }) as Dossier;

  it('follows the dossier through the three steps of the bar', () => {
    expect(candidacyStep(undefined, null)).toEqual({ kind: 'LOADING', done: 0 });
    expect(candidacyStep(null, null)).toEqual({ kind: 'NONE', done: 0 });
    expect(candidacyStep(dossier('BROUILLON'), null)).toEqual({ kind: 'DRAFT', done: 0, dossierId: 4 });
    expect(candidacyStep(dossier('DEPOSE'), null).done).toBe(1);
    expect(candidacyStep(dossier('EN_EXAMEN'), null).done).toBe(2);
    expect(candidacyStep(dossier('PAS_ENCORE'), null)).toEqual({ kind: 'PAS_ENCORE', done: 3, dossierId: 4 });
  });

  it('says member as soon as the membership exists', () => {
    expect(candidacyStep(null, { memberNumber: 'KH-2026-0001' } as Membership).kind).toBe('MEMBER');
  });
});

describe('messages panel helpers', () => {
  const c = { clientId: 2, clientName: 'Zitouna Oils', freelancerId: 3, freelancerName: 'Yasmine Trabelsi' } as Conversation;

  it('names the other person of the conversation', () => {
    expect(otherName(c, 2)).toBe('Yasmine Trabelsi');
    expect(otherName(c, 3)).toBe('Zitouna Oils');
  });

  it('shows the time only for a message of today', () => {
    const now = new Date(2026, 11, 15, 18, 0);
    expect(isToday(new Date(2026, 11, 15, 9, 30).toISOString(), now)).toBe(true);
    expect(isToday(new Date(2026, 11, 14, 23, 0).toISOString(), now)).toBe(false);
    expect(isToday(null, now)).toBe(false);
  });
});

describe('OfferCardComponent', () => {
  function render(signedIn: boolean) {
    TestBed.configureTestingModule({ imports: [OfferCardComponent], providers: providers() });
    const fixture = TestBed.createComponent(OfferCardComponent);
    fixture.componentRef.setInput('offer', offer);
    fixture.componentRef.setInput('signedIn', signedIn);
    fixture.detectChanges();
    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  it('shows the price in dinars without decimals and lets a member contact', () => {
    const { fixture, el } = render(true);
    expect(el.textContent!.replace(/\s/g, ' ')).toContain('4 800 DT');
    let contacted: number | undefined;
    fixture.componentInstance.contact.subscribe(o => contacted = o);
    (el.querySelector('button') as HTMLButtonElement).click();
    expect(contacted).toBe(3);
  });

  it('draws the level with the engraved seal and « Contacter » with the engraved message', () => {
    const { el } = render(true);
    expect(icon(el, '.level')).toBe('seal');
    expect(icon(el, '.contact')).toBe('message');
  });

  it('offers to join Khademni to a visitor instead of contacting', () => {
    const { el } = render(false);
    expect(el.querySelector('button')).toBeNull();
    expect(el.querySelector('a[href="/register"]')).not.toBeNull();
  });
});

describe('PostCardComponent', () => {
  function render(signedIn: boolean, p: FeedPost = post) {
    TestBed.configureTestingModule({ imports: [PostCardComponent], providers: providers() });
    const fixture = TestBed.createComponent(PostCardComponent);
    fixture.componentRef.setInput('post', p);
    fixture.componentRef.setInput('signedIn', signedIn);
    fixture.detectChanges();
    return { fixture, el: fixture.nativeElement as HTMLElement, http: TestBed.inject(HttpTestingController) };
  }

  it('shows no counter: no figure in the post, its actions or its author', () => {
    const { el } = render(true);
    const shown = el.textContent!.replace(post.createdAt, '').replace(/\d{4}/g, '').replace(/\d{1,2}[/:.]\d{1,2}/g, '');
    expect(shown).not.toMatch(/\d/);
  });

  it('likes at once and tells the server', () => {
    const { fixture, el, http } = render(true);
    let changed: FeedPost | undefined;
    fixture.componentInstance.changed.subscribe(p => changed = p);
    (el.querySelector('.actions button') as HTMLButtonElement).click();
    expect(changed?.liked).toBe(true);
    http.expectOne(r => r.method === 'PUT' && r.url === `${api}/api/feed/7/like`).flush({ liked: true });
  });

  it('uses the engraved icons for the actions of a post and « Suivre »', () => {
    const { el } = render(true);
    const actions = [...el.querySelectorAll('.actions .action')].map(a => icon(a as HTMLElement));
    expect(actions).toEqual(['heart', 'comment', 'sail', 'message']);
    expect(icon(el, 'button.follow')).toBe('plus');
    expect(el.querySelector('.actions mat-icon')).toBeNull();
  });

  it('sends a visitor to the sign-up instead of liking, following or writing', () => {
    const { el } = render(false);
    expect(el.querySelector('.actions button[aria-pressed]')).toBeNull();
    expect(el.querySelector('button.follow')).toBeNull();
    expect(el.querySelectorAll('a[href="/register"]').length).toBeGreaterThanOrEqual(3);
  });
});

describe('AccueilComponent', () => {
  afterEach(() => localStorage.clear());

  it('lets a visitor read the feed but not publish', () => {
    TestBed.configureTestingModule({ imports: [AccueilComponent], providers: providers() });
    const fixture = TestBed.createComponent(AccueilComponent);
    fixture.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    http.match(r => r.url.endsWith('/api/feed'))[0].flush({ items: [post], hasMore: false });
    http.match(r => r.url.endsWith('/api/offers'))[0].flush([offer]);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelectorAll('app-post-card').length).toBe(1);
    expect(el.querySelector('.composer')).toBeNull();
    expect(el.querySelector('.join-card')).not.toBeNull();
    expect(el.querySelector('app-messages-dock')).toBeNull();
  });

  /** The page as a freelancer, the membership answered by the server (null: not a member yet). */
  function asFreelancer(membership: Membership | null) {
    localStorage.setItem('auth', JSON.stringify({
      token: 't', userId: 7, email: 'salma@example.test', role: Role.FREELANCER, name: 'Salma Ben Ali'
    }));
    TestBed.configureTestingModule({ imports: [AccueilComponent], providers: providers() });
    const t = TestBed.inject(TranslateService);
    t.setTranslation('fr', fr);
    t.use('fr');
    const fixture = TestBed.createComponent(AccueilComponent);
    fixture.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    const call = http.expectOne(r => r.url.endsWith('/api/selection/members/7'));
    if (membership) call.flush(membership); else call.flush({}, { status: 404, statusText: 'Not Found' });
    http.match(r => r.url.includes('/dossiers')).forEach(r => r.flush([]));
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('tells the voyage: the shore, the offers on the sea, the wave, the crossing, the island', () => {
    TestBed.configureTestingModule({ imports: [AccueilComponent], providers: providers() });
    const fixture = TestBed.createComponent(AccueilComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const order = [...el.querySelectorAll('kh-scene-rivage, .mer, kh-lisiere, .feed, kh-scene-ile')].map(e =>
      e.tagName.toLowerCase().startsWith('kh-') ? e.tagName.toLowerCase() : e.className.split(' ')[0]);
    expect(order).toEqual(['kh-scene-rivage', 'mer', 'kh-lisiere', 'feed', 'kh-scene-ile']);
    expect(el.querySelectorAll('.etapes li').length).toBe(3);
    // The header sits on the sky of the gravure, inside the shore
    expect(el.querySelector('.rivage > .top')).not.toBeNull();
  });

  it('shows a visitor an empty card to open, with a way to sign up', () => {
    TestBed.configureTestingModule({ imports: [AccueilComponent], providers: providers() });
    const fixture = TestBed.createComponent(AccueilComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('#carte kh-carte-membre .carte.visiteur')).not.toBeNull();
    expect(el.querySelector('#carte a[href="/register"]')).not.toBeNull();
  });

  it('puts the open card first in the right column of a member, with what it opens', () => {
    const el = asFreelancer({
      userId: 7, memberNumber: 'KH-2026-0058', founder: false, admittedOn: '2026-12-04',
      promotion: { id: 2, name: 'Djerba' }
    });
    expect(el.querySelector('.side')!.firstElementChild!.id).toBe('carte');
    expect(el.querySelector('#carte .carte.membre')).not.toBeNull();
    expect(el.querySelector('#carte')!.textContent).toContain('KH 2026 · 0058');
    expect(el.querySelectorAll('.perks li').length).toBe(4);
    expect(el.querySelector('.salut')!.textContent!.trim()).toBe('Bon retour à bord, Salma.');
  });

  it('gives a member three tabs: everybody, the people followed, the offers of the members', () => {
    const el = asFreelancer(null);
    const http = TestBed.inject(HttpTestingController);
    http.match(r => r.url.endsWith('/api/feed') && !r.params.has('following'))[0].flush({ items: [post], hasMore: false });
    http.match(r => r.url.endsWith('/api/offers'))[0].flush([offer]);
    const tabs = () => [...el.querySelectorAll('[role="tablist"] [role="tab"]')] as HTMLButtonElement[];
    expect(tabs().map(t => t.textContent!.trim())).toEqual(['Pour toi', 'Abonnements', 'Offres des membres']);
    expect(tabs()[0].getAttribute('aria-selected')).toBe('true');
    // The offers moved into their tab: no sea, no island once in the frame
    expect(el.querySelector('.mer')).toBeNull();
    expect(el.querySelector('kh-scene-ile')).toBeNull();

    tabs()[1].click();
    TestBed.tick();
    const following = http.expectOne(r => r.url.endsWith('/api/feed') && r.params.get('following') === 'true');
    following.flush({ items: [], hasMore: false });
    TestBed.tick();
    expect(tabs()[1].getAttribute('aria-selected')).toBe('true');
    expect(el.querySelector('#panneau-accueil')!.getAttribute('aria-labelledby')).toBe('onglet-abonnements');
    expect(el.querySelector('#panneau-accueil .empty-card')!.textContent).toContain('Tu ne suis encore personne');
    expect(el.querySelector('.composer')).not.toBeNull();

    // The arrow key moves to the next tab: the offers, without the composer
    tabs()[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    TestBed.tick();
    expect(tabs()[2].getAttribute('aria-selected')).toBe('true');
    expect(el.querySelectorAll('#panneau-accueil app-offer-card').length).toBe(1);
    expect(el.querySelector('.composer')).toBeNull();
  });

  it('greys the card of a candidate and shows the progress of the dossier', () => {
    const el = asFreelancer(null);
    expect(el.querySelector('#carte .carte.candidat')).not.toBeNull();
    expect(el.querySelector('#carte .steps')).not.toBeNull();
    expect(el.querySelector('.perks')).toBeNull();
  });
});
