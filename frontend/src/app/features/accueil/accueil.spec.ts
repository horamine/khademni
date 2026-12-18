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
import { Author, Banner, FeedPost, Offer, Story } from '../../core/models/social.model';
import { Conversation } from '../../core/models/messaging.model';
import { Dossier } from '../../core/models/selection.model';
import { Membership } from '../../core/models/profile.model';
import { Role } from '../../core/models/user.model';
import { environment } from '../../../environments/environment';
import { ThemeService } from '../../core/services/theme.service';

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
  level: 'CONFIRMED', ratingAverage: 4.9, ratingCount: 23, imageUrl: null, createdAt: '2026-12-01T10:00:00', mine: false,
  saved: false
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
    (el.querySelector('button.contact') as HTMLButtonElement).click();
    expect(contacted).toBe(3);
  });

  it('cuts the thumbnail as a door and keeps the offer with the heart, telling the server', () => {
    const { fixture, el } = render(true);
    expect(el.querySelector('.porte .thumb')).not.toBeNull();
    const coeur = el.querySelector<HTMLButtonElement>('.coeur')!;
    expect(coeur.getAttribute('aria-pressed')).toBe('false');
    expect(coeur.getAttribute('aria-label')).toBe('KH.OFFRE.ENREGISTRER');
    expect(icon(el, '.coeur')).toBe('heart-line');
    const changes: { id: number; saved: boolean }[] = [];
    fixture.componentInstance.savedChange.subscribe(c => changes.push(c));
    coeur.click();
    expect(changes).toEqual([{ id: 1, saved: true }]);
    TestBed.inject(HttpTestingController)
      .expectOne(r => r.method === 'PUT' && r.url === `${api}/api/offers/1/save`).flush({ saved: true });

    fixture.componentRef.setInput('offer', { ...offer, saved: true });
    fixture.detectChanges();
    expect(coeur.getAttribute('aria-pressed')).toBe('true');
    expect(coeur.getAttribute('aria-label')).toBe('KH.OFFRE.RETIRER');
    expect(icon(el, '.coeur')).toBe('heart');
  });

  it('gives the heart back when the server refuses', () => {
    const { fixture, el } = render(true);
    const changes: { id: number; saved: boolean }[] = [];
    fixture.componentInstance.savedChange.subscribe(c => changes.push(c));
    el.querySelector<HTMLButtonElement>('.coeur')!.click();
    TestBed.inject(HttpTestingController)
      .expectOne(`${api}/api/offers/1/save`).flush({}, { status: 500, statusText: 'Erreur' });
    expect(changes).toEqual([{ id: 1, saved: true }, { id: 1, saved: false }]);
  });

  it('shows no heart on one\'s own offer', () => {
    TestBed.configureTestingModule({ imports: [OfferCardComponent], providers: providers() });
    const fixture = TestBed.createComponent(OfferCardComponent);
    fixture.componentRef.setInput('offer', { ...offer, mine: true });
    fixture.componentRef.setInput('signedIn', true);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.coeur')).toBeNull();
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
  });

  describe('signed in, under the scene of the frame (docs/design/khademni-identite-accueil.html)', () => {
    it('shows no old hero: no big logo, no sentence of the récit, no « Voir ma carte »', () => {
      const el = asFreelancer(null);
      expect(el.querySelector('.hero')).toBeNull();
      expect(el.querySelector('#hero-title')).toBeNull();
      expect(el.querySelector('h1')).toBeNull();
      expect(el.textContent).not.toContain(fr.RECIT.HERO_TEXT);
      expect(el.textContent).not.toContain('Bon retour à bord');
      expect(el.textContent).not.toContain(fr.RECIT.SEE_CARD);
    });

    it('writes « La traversée » nowhere in the page: the scene of the frame writes it once', () => {
      const el = asFreelancer(null);
      expect(el.textContent).not.toContain(fr.KH.SCENE.FIL);
      expect(el.textContent).not.toContain(fr.RECIT.FEED_KICKER);
      // The feed is a plain <kh-bloc>: no kicker, no big boat
      const fil = el.querySelector('kh-bloc.fil-bloc')!;
      expect(fil).not.toBeNull();
      expect(fil.querySelector('h2')!.textContent).toContain(fr.PLATFORM.FEED.TITLE);
      expect(fil.querySelector('.kicker')).toBeNull();
      expect(el.querySelector('kh-motif')).toBeNull();
    });

    it('puts the tabs of the trades in the card of the feed, never on the sea', () => {
      const el = asFreelancer(null);
      const carte = el.querySelector('kh-bloc.fil-bloc .fil-carte')!;
      expect(carte.querySelector('[role="tablist"]')).not.toBeNull();
      expect(carte.querySelector('nav.trades')).not.toBeNull();
      expect(el.querySelectorAll('nav.trades').length).toBe(1);
      expect(el.querySelector('.rivage nav.trades')).toBeNull();
    });

    it('folds the Messages panel at first: only its bar', () => {
      const el = asFreelancer(null);
      const tete = el.querySelector('app-messages-dock .dock-head')!;
      expect(tete.getAttribute('aria-expanded')).toBe('false');
      expect(el.querySelector('app-messages-dock #dock-list')).toBeNull();
    });

    it('keeps the markers in the start margin: the right column is a .kh-colonne', () => {
      const el = asFreelancer(null);
      expect(el.querySelector('aside.side')!.classList).toContain('kh-colonne');
    });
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

  describe('the top of the thread, signed in', () => {
    const zitouna: Author = {
      id: 9, name: 'Leila Ben Ali', role: Role.CLIENT, headline: 'Zitouna Oils', city: 'ZAGHOUAN',
      photoUrl: null, memberSince: null, founder: false
    };
    const stories: Story[] = [
      { author: zitouna, activeAt: '2026-12-17T14:00:00+01:00', following: true },
      { author: yasmine, activeAt: '2026-12-17T13:00:00+01:00', following: false }
    ];
    const bannieres: Banner[] = [
      { id: 1, tone: 'NUIT', kickerFr: 'Promotion Djerba', kickerAr: 'دفعة جربة', titleFr: 'Les candidatures sont ouvertes.',
        titleAr: 'باب الترشّح مفتوح.', textFr: 'Dépose tes trois meilleurs projets.', textAr: null,
        ctaFr: 'Candidater', ctaAr: 'ترشّح', link: '/freelancer/selection', position: 0, active: true },
      { id: 2, tone: 'SABLE', kickerFr: 'Mission à la une', kickerAr: null, titleFr: 'Médina Bike cherche son appli.',
        titleAr: null, textFr: 'Suivi des livraisons à Tunis.', textAr: null, ctaFr: 'Voir la mission', ctaAr: null,
        link: '/freelancer/projects?id=3', position: 1, active: true }
    ];

    function remplir(el: HTMLElement, s: Story[] = stories, b: Banner[] = bannieres) {
      const http = TestBed.inject(HttpTestingController);
      http.expectOne(`${api}/api/feed/stories`).flush(s);
      http.expectOne(`${api}/api/feed/une`).flush(b);
      http.match(r => r.url.endsWith('/api/offers'))[0].flush([offer, { ...offer, id: 2, title: 'Je dessine ton logo' }]);
      TestBed.tick();
      return el;
    }

    it('shows who sailed today, after « Ton récit », a link to the profile of each freelancer', () => {
      const el = remplir(asFreelancer(null));
      const items = [...el.querySelectorAll('.stories li')];
      expect(items.length).toBe(3);
      expect(items[0].textContent!.trim()).toBe('Ton récit');
      expect(items[1].querySelector('a')).toBeNull();
      expect(items[1].querySelector('.story')!.getAttribute('aria-label')).toBe('Leila Ben Ali');
      expect(items[1].querySelector('.prenom')!.textContent!.trim()).toBe('Leila');
      expect(items[2].querySelector('a')!.getAttribute('href')).toBe('/freelancers/3');
      expect(el.querySelector('.stories')!.getAttribute('aria-label')).toBe("Membres actifs aujourd'hui");
      expect(el.querySelector('.note-stories')!.textContent).toContain('ils ont navigué aujourd’hui');
    });

    it('shows no stories nor « À la une » when nobody sailed and the admin chose nothing', () => {
      const el = remplir(asFreelancer(null), [], []);
      expect(el.querySelector('.stories')).toBeNull();
      expect(el.querySelector('.note-stories')).toBeNull();
      expect(el.querySelector('.une')).toBeNull();
      expect(el.querySelector('.offres-rangee')).not.toBeNull();
    });

    it('puts the banners of the admin in « À la une », with their colour and their link', () => {
      const el = remplir(asFreelancer(null));
      const cartes = [...el.querySelectorAll('.une .banniere')];
      expect(cartes.map(c => c.getAttribute('data-ton'))).toEqual(['NUIT', 'SABLE']);
      expect(cartes[0].querySelector('h3')!.textContent).toBe('Les candidatures sont ouvertes.');
      expect(cartes[1].querySelector('.banniere-cta')!.getAttribute('href')).toBe('/freelancer/projects?id=3');
      expect(el.querySelectorAll('.une .point').length).toBe(2);
      expect(el.querySelector('.une section')!.getAttribute('aria-roledescription')).toBe('carrousel');
    });

    it('writes the banners in Arabic, the French text when the admin wrote none', () => {
      const el = asFreelancer(null);
      TestBed.inject(ThemeService).lang.set('ar');
      remplir(el);
      const premiere = el.querySelector('.une .banniere')!;
      expect(premiere.querySelector('.banniere-kicker')!.textContent).toBe('دفعة جربة');
      expect(premiere.querySelector('h3')!.textContent).toBe('باب الترشّح مفتوح.');
      expect(premiere.querySelector('p')!.textContent).toBe('Dépose tes trois meilleurs projets.');
    });

    it('lays the offers in a row of doors whose heart is the same in the « Offres » tab', () => {
      const el = remplir(asFreelancer(null));
      const rangee = () => [...el.querySelectorAll<HTMLElement>('.offres-rangee app-offer-card')];
      expect(rangee().length).toBe(2);
      rangee()[1].querySelector<HTMLButtonElement>('.coeur')!.click();
      TestBed.inject(HttpTestingController).expectOne(`${api}/api/offers/2/save`).flush({ saved: true });
      TestBed.tick();
      expect(rangee()[1].querySelector('.coeur')!.getAttribute('aria-pressed')).toBe('true');

      // « Tout voir » opens the « Offres des membres » tab, where the heart is given too
      el.querySelector<HTMLButtonElement>('.voir-offres')!.click();
      TestBed.tick();
      const onglet = [...el.querySelectorAll<HTMLElement>('#panneau-accueil app-offer-card')];
      expect(onglet.length).toBe(2);
      expect(onglet[1].querySelector('.coeur')!.getAttribute('aria-pressed')).toBe('true');
      expect(onglet[0].querySelector('.coeur')!.getAttribute('aria-pressed')).toBe('false');
    });
  });

  it('greys the card of a candidate and shows the progress of the dossier', () => {
    const el = asFreelancer(null);
    expect(el.querySelector('#carte .carte.candidat')).not.toBeNull();
    expect(el.querySelector('#carte .steps')).not.toBeNull();
    expect(el.querySelector('.perks')).toBeNull();
  });
});
