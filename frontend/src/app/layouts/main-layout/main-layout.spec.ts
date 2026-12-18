import { TestBed } from '@angular/core/testing';
import { Component, signal } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { Router, provideRouter } from '@angular/router';
import { BreakpointObserver, BreakpointState } from '@angular/cdk/layout';
import { provideTranslateService } from '@ngx-translate/core';
import { BehaviorSubject, Subject, of } from 'rxjs';
import { MainLayout } from './main-layout';
import { RealtimeService } from '../../core/services/realtime.service';
import { NotificationsService } from '../../core/services/notifications.service';
import { MessagingService } from '../../core/services/messaging.service';
import { PortfolioStatusService } from '../../core/services/portfolio-status.service';

@Component({ template: '<p class="page">page</p>' })
class EmptyPage {}

type Who = 'FREELANCER' | 'CLIENT' | 'ADMIN' | null;

async function setup(options: { mobile?: boolean; who?: Who; url?: string; unread?: number; portfolio?: number } = {}) {
  const { mobile = false, who = 'FREELANCER', url = '/freelancer/dashboard', unread = 0, portfolio } = options;
  const completion = portfolio == null ? null
    : { percent: portfolio, missing: ['CV'], threshold: 90, publicProfile: portfolio >= 90 };
  if (who) {
    localStorage.setItem('auth', JSON.stringify({ token: 't', userId: 6, email: 'x@x.tn', role: who, name: 'Salma Ben Ali' }));
  }
  const breakpoint = new BehaviorSubject<BreakpointState>({ matches: mobile, breakpoints: {} });
  TestBed.configureTestingModule({
    imports: [MainLayout],
    providers: [
      provideHttpClient(), provideHttpClientTesting(), provideTranslateService(),
      provideRouter([{ path: '**', component: EmptyPage }]),
      { provide: BreakpointObserver, useValue: { observe: () => breakpoint } },
      { provide: RealtimeService, useValue: { connected: signal(false), events$: new Subject(), connected$: new Subject(), start: async () => undefined, stop: () => undefined } },
      { provide: NotificationsService, useValue: { items: signal([]), unreadCount: signal(0), hasMore: signal(false), start: () => undefined, stop: () => undefined } },
      { provide: MessagingService, useValue: { unreadTotal: signal(unread), list: () => of([]) } },
      { provide: PortfolioStatusService, useValue: {
        completion: signal(completion), belowThreshold: signal(completion != null && completion.percent < 90),
        load: () => of(completion), refresh: () => undefined, set: () => undefined, clear: () => undefined
      } }
    ]
  });
  const router = TestBed.inject(Router);
  const fixture = TestBed.createComponent(MainLayout);
  await router.navigateByUrl(url);
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  return { fixture, el, router, breakpoint };
}

/** The translation keys of the links of a navigation (no translations loaded: the keys show). */
function labels(root: Element | null): string[] {
  return [...(root?.querySelectorAll(':scope > .lien, :scope > a') ?? [])]
    .map(a => (a.querySelector('span:not(.pastille)')?.textContent ?? a.textContent ?? '').trim());
}

describe('MainLayout: the frame of the connected pages', () => {
  afterEach(() => localStorage.clear());

  it('lays a signed-in page in <kh-shell>: floating sidebar, top bar, scene of the space, content', async () => {
    const { el } = await setup();
    const shell = el.querySelector('kh-shell')!;
    expect(shell).not.toBeNull();
    expect(shell.querySelector('aside.barre')).not.toBeNull();
    // The drawn logo, cream on the ink sidebar, never the word in text
    expect(shell.querySelector('aside.barre kh-logo img')!.getAttribute('src')).toBe('brand/khademni-logo-clair.svg');
    expect(shell.querySelector('aside.barre kh-logo a')!.getAttribute('href')).toBe('/accueil');
    expect(shell.querySelector('header.haut form[role="search"]')).not.toBeNull();
    expect(shell.querySelector('kh-scene')!.getAttribute('data-type')).toBe('freelance');
    expect(shell.querySelector('main#kh-contenu .kh-grille .kh-plein .page')).not.toBeNull();
    // No Material sidenav any more
    expect(el.querySelector('mat-sidenav')).toBeNull();
  });

  it('shows the navigation of the freelancer, with the active page lit and its sub-pages', async () => {
    const { el } = await setup({ url: '/freelancer/contracts' });
    const nav = el.querySelector('aside nav')!;
    expect(labels(nav)).toEqual([
      'KH.NAV.HOME', 'KH.NAV.MISSIONS', 'KH.NAV.MESSAGES', 'KH.NAV.MY_SPACE', 'KH.NAV.PORTFOLIO', 'KH.NAV.NETWORK',
      'KH.NAV.SETTINGS'
    ]);
    const actif = nav.querySelector('.lien.actif')!;
    expect(actif.getAttribute('data-lien')).toBe('KH.NAV.MY_SPACE');
    expect(actif.getAttribute('aria-current')).toBe('page');
    expect(nav.querySelectorAll('.lien.actif').length).toBe(1);
    const sub = [...nav.querySelectorAll('.enfants a')].map(a => a.getAttribute('href'));
    expect(sub).toEqual(['/freelancer/contracts', '/freelancer/selection']);
    // Engraved icons only
    expect(nav.querySelectorAll('mat-icon').length).toBe(0);
    expect(nav.querySelectorAll('kh-icone').length).toBe(7);
  });

  it('gives the company and the admin their own navigation, scene and main button', async () => {
    const company = await setup({ who: 'CLIENT', url: '/client/projects/12' });
    expect(labels(company.el.querySelector('aside nav'))).toEqual([
      'KH.NAV.HOME', 'KH.NAV.TALENTS', 'KH.NAV.MESSAGES', 'KH.NAV.DASHBOARD', 'KH.NAV.MY_MISSIONS', 'KH.NAV.PAYMENTS',
      'KH.NAV.SETTINGS'
    ]);
    expect(company.el.querySelector('.lien.actif')!.getAttribute('data-lien')).toBe('KH.NAV.MY_MISSIONS');
    expect(company.el.querySelector('kh-scene')!.getAttribute('data-type')).toBe('entreprise');
    expect(company.el.querySelector('a.principal')!.getAttribute('href')).toBe('/client/create-project');
    TestBed.resetTestingModule();
    localStorage.clear();

    const admin = await setup({ who: 'ADMIN', url: '/admin/applications' });
    expect(labels(admin.el.querySelector('aside nav'))).toEqual([
      'KH.NAV.HOME', 'KH.NAV.MESSAGES', 'KH.NAV.OVERVIEW', 'KH.NAV.SELECTION', 'KH.NAV.USERS', 'KH.NAV.UNE', 'KH.NAV.MODERATION',
      'KH.NAV.SETTINGS'
    ]);
    expect(admin.el.querySelector('.lien.actif')!.getAttribute('data-lien')).toBe('KH.NAV.MODERATION');
    expect(admin.el.querySelector('kh-scene')!.getAttribute('data-type')).toBe('admin');
  });

  it('puts the unread messages on the Messages entry', async () => {
    const { el } = await setup({ unread: 3 });
    const messages = el.querySelector('aside [data-lien="KH.NAV.MESSAGES"]')!;
    expect(messages.querySelector('.pastille')!.textContent!.trim()).toBe('3');
  });

  it('searches from the top bar on the home page', async () => {
    const { el, fixture, router } = await setup();
    const input = el.querySelector('header.haut input[type="search"]') as HTMLInputElement;
    input.value = 'logo';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    el.querySelector('header.haut form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    expect(router.url).toBe('/accueil?q=logo');
  });

  it('turns the sidebar into a bottom bar of five links on a phone', async () => {
    const { el } = await setup({ mobile: true });
    expect(el.querySelector('aside.barre')).toBeNull();
    expect(el.querySelector('header.haut kh-logo img')!.getAttribute('src')).toBe('brand/khademni-logo.svg');
    const bottom = el.querySelector('nav.bas')!;
    expect([...bottom.querySelectorAll('a .libelle')].map(s => s.textContent!.trim())).toEqual([
      'KH.NAV.HOME', 'KH.NAV.MISSIONS', 'KH.NAV.MESSAGES', 'KH.NAV.MY_SPACE', 'KH.NAV.PORTFOLIO'
    ]);
    expect(bottom.querySelector('a.actif')!.getAttribute('href')).toBe('/freelancer/dashboard');
    // The rest of the pages are in the menu of the avatar
    expect(el.querySelector('header.haut button.avatar')).not.toBeNull();
  });

  describe('the home page: its header on the sky of the scene, the cards under it', () => {
    it('writes « La traversée » once, then « Accueil » and a short sentence, inside the scene', async () => {
      const { el } = await setup({ url: '/accueil' });
      const scene = el.querySelector('kh-scene')!;
      expect(scene.classList).toContain('scene-accueil');
      expect(el.querySelectorAll('.surtitre').length).toBe(1);
      expect(scene.querySelector('.surtitre')!.textContent!.trim()).toBe('KH.SCENE.FIL');
      expect(scene.querySelector('h1.scene-titre')!.textContent!.trim()).toBe('KH.NAV.HOME');
      expect(scene.querySelector('.scene-phrase')!.textContent!.trim()).toBe('RECIT.WELCOME_BACK');
      expect(el.querySelectorAll('h1').length).toBe(1);
    });

    it('keeps the other spaces as they were: no title of the home page in their scene', async () => {
      const { el } = await setup();
      expect(el.querySelector('kh-scene')!.classList).not.toContain('scene-accueil');
      expect(el.querySelector('kh-scene h1')).toBeNull();
    });

    it('lays the portfolio banner first in the content, out of the scene', async () => {
      const { el } = await setup({ url: '/accueil', portfolio: 80 });
      const bandeau = el.querySelector('[data-portfolio-banner]')!;
      expect(bandeau).not.toBeNull();
      expect(bandeau.closest('kh-scene')).toBeNull();
      expect(el.querySelector('kh-scene app-portfolio-banner')).toBeNull();
      const plein = el.querySelector('main#kh-contenu .kh-plein')!;
      expect(plein.firstElementChild!.tagName.toLowerCase()).toBe('app-portfolio-banner');
      // A glass card, full width of the grid
      expect(bandeau.classList).toContain('kh-verre');
    });
  });

  it('keeps the bare page for a visitor on the home page, and the frame once signed in', async () => {
    const visitor = await setup({ who: null, url: '/accueil' });
    expect(visitor.el.querySelector('kh-shell')).toBeNull();
    expect(visitor.el.querySelector('.public-shell')).toBeNull();
    TestBed.resetTestingModule();

    const member = await setup({ url: '/accueil' });
    expect(member.el.querySelector('kh-shell')).not.toBeNull();
    expect(member.el.querySelector('kh-scene')!.getAttribute('data-type')).toBe('fil');
    expect(member.el.querySelector('[data-lien="KH.NAV.HOME"]')!.classList).toContain('actif');
  });

  it('keeps the public navigation for a visitor elsewhere', async () => {
    const { el } = await setup({ who: null, url: '/standard' });
    expect(el.querySelector('kh-shell')).toBeNull();
    expect(el.querySelector('.public-shell header.k-nav')).not.toBeNull();
    expect(el.querySelector('.public-shell header.k-nav kh-logo a')!.getAttribute('href')).toBe('/');
    expect(el.querySelector('.public-shell footer kh-logo img')).not.toBeNull();
  });
});
