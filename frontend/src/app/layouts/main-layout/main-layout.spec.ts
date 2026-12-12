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

@Component({ template: '' })
class EmptyPage {}

function setup(mobile: boolean) {
  localStorage.setItem('auth', JSON.stringify({ token: 't', userId: 6, email: 'x@x.tn', role: 'CLIENT', name: 'Sami' }));
  const breakpoint = new BehaviorSubject<BreakpointState>({ matches: mobile, breakpoints: {} });
  TestBed.configureTestingModule({
    imports: [MainLayout],
    providers: [
      provideHttpClient(), provideHttpClientTesting(), provideTranslateService(),
      provideRouter([{ path: '**', component: EmptyPage }]),
      { provide: BreakpointObserver, useValue: { observe: () => breakpoint } },
      { provide: RealtimeService, useValue: { connected: signal(false), events$: new Subject(), connected$: new Subject(), start: async () => undefined, stop: () => undefined } },
      { provide: NotificationsService, useValue: { items: signal([]), unreadCount: signal(0), hasMore: signal(false), start: () => undefined, stop: () => undefined } },
      { provide: MessagingService, useValue: { unreadTotal: signal(0), list: () => of([]) } }
    ]
  });
  const fixture = TestBed.createComponent(MainLayout);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const sidenav = () => el.querySelector('mat-sidenav') as HTMLElement;
  const menuButton = () => el.querySelector('.menu-btn') as HTMLButtonElement;
  return { fixture, el, sidenav, menuButton, breakpoint, layout: fixture.componentInstance };
}

describe('MainLayout sidebar', () => {
  afterEach(() => localStorage.clear());

  it('stays open beside the page on a wide screen, the menu button folds it into a rail', () => {
    const { fixture, sidenav, menuButton, layout } = setup(false);
    expect(layout.sidenavMode()).toBe('side');
    expect(layout.sidenavOpened()).toBe(true);
    menuButton().click();
    fixture.detectChanges();
    expect(sidenav().classList).toContain('collapsed');
    expect(layout.sidenavOpened()).toBe(true);
  });

  it('becomes a closed drawer over the page on a phone, opened by the menu button', () => {
    const { fixture, sidenav, menuButton, layout } = setup(true);
    expect(layout.sidenavMode()).toBe('over');
    expect(layout.sidenavOpened()).toBe(false);
    expect(menuButton().getAttribute('aria-expanded')).toBe('false');

    menuButton().click();
    fixture.detectChanges();
    expect(layout.sidenavOpened()).toBe(true);
    expect(menuButton().getAttribute('aria-expanded')).toBe('true');
    // The drawer always shows the labels, never the narrow rail
    expect(sidenav().classList).not.toContain('collapsed');
    expect(sidenav().classList).toContain('drawer');
  });

  it('closes the drawer after following a link', async () => {
    const { fixture, menuButton, layout } = setup(true);
    menuButton().click();
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/client/projects');
    expect(layout.drawerOpen()).toBe(false);
  });

  it('closes the drawer as soon as a link in it is clicked, even the current page', () => {
    const { fixture, el, menuButton, layout } = setup(true);
    menuButton().click();
    fixture.detectChanges();
    (el.querySelector('mat-sidenav a.nav-item') as HTMLAnchorElement).click();
    expect(layout.drawerOpen()).toBe(false);
  });

  it('closes the drawer when the backdrop is touched', () => {
    const { fixture, menuButton, layout } = setup(true);
    menuButton().click();
    fixture.detectChanges();
    // Material reports the backdrop click (or Escape) through openedChange
    layout.onSidenavOpenedChange(false);
    expect(layout.drawerOpen()).toBe(false);
  });

  it('keeps only the menu, the logo and the bell in the top bar on a phone', () => {
    const { el } = setup(true);
    const topbar = el.querySelector('.app-topbar') as HTMLElement;
    expect(topbar.querySelector('.menu-btn')).not.toBeNull();
    expect(topbar.querySelector('app-logo')).not.toBeNull();
    expect(topbar.querySelector('app-notification-bell')).not.toBeNull();
    expect(topbar.querySelector('.lang-link')).toBeNull();
    expect(topbar.querySelector('.user-menu-btn')).toBeNull();
    // Language and theme move into the drawer
    expect(el.querySelector('mat-sidenav .drawer-lang')).not.toBeNull();
    expect(el.querySelector('mat-sidenav .drawer-theme')).not.toBeNull();
  });

  it('keeps the full top bar on a wide screen', () => {
    const { el } = setup(false);
    const topbar = el.querySelector('.app-topbar') as HTMLElement;
    expect(topbar.querySelector('app-logo')).toBeNull();
    expect(topbar.querySelector('.lang-link')).not.toBeNull();
    expect(topbar.querySelector('.user-menu-btn')).not.toBeNull();
    expect(el.querySelector('mat-sidenav .drawer-lang')).toBeNull();
  });

  it('does not leave the drawer open when the screen gets wide again', () => {
    const { fixture, menuButton, layout, breakpoint } = setup(true);
    menuButton().click();
    fixture.detectChanges();
    breakpoint.next({ matches: false, breakpoints: {} });
    fixture.detectChanges();
    expect(layout.drawerOpen()).toBe(false);
    expect(layout.sidenavMode()).toBe('side');
  });
});
