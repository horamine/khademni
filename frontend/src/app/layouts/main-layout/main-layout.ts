import { Component, DestroyRef, computed, effect, inject, signal, untracked } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { BreakpointObserver } from '@angular/cdk/layout';
import { NavigationEnd, NavigationStart, Router, RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { filter, map } from 'rxjs';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatDrawerMode, MatSidenavModule } from '@angular/material/sidenav';
import { MatListModule } from '@angular/material/list';
import { MatDividerModule } from '@angular/material/divider';
import { MatTooltipModule } from '@angular/material/tooltip';
import { TranslateModule } from '@ngx-translate/core';
import { AuthService } from '../../core/services/auth.service';
import { ThemeService } from '../../core/services/theme.service';
import { Role } from '../../core/models/user.model';
import { LogoComponent } from '../../shared/components/logo/logo';
import { NotificationBellComponent } from '../../shared/components/notification-bell/notification-bell';
import { RealtimeService } from '../../core/services/realtime.service';
import { NotificationsService } from '../../core/services/notifications.service';
import { MessagingService } from '../../core/services/messaging.service';
import { SelectionService } from '../../core/services/selection.service';
import { PortfolioStatusService } from '../../core/services/portfolio-status.service';
import { ProgressService } from '../../core/services/progress.service';
import { PortfolioBannerComponent } from '../../shared/components/portfolio-banner/portfolio-banner';
import { GuideBubbleComponent } from '../../shared/components/guide-bubble/guide-bubble';
import { GuideService } from '../../core/services/guide.service';

/** Phones: the sidebar becomes a drawer over the page. */
export const MOBILE_QUERY = '(max-width: 767.98px)';

/** Pages with their own header (see docs/design/khademni-plateforme.html). */
export const BARE_PATHS = ['/accueil'];

@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [
    CommonModule, RouterOutlet, RouterLink, RouterLinkActive,
    MatButtonModule, MatIconModule, MatMenuModule,
    MatSidenavModule, MatListModule, MatDividerModule, MatTooltipModule,
    TranslateModule,
    LogoComponent, NotificationBellComponent, PortfolioBannerComponent, GuideBubbleComponent
  ],
  templateUrl: './main-layout.html',
  styleUrl: './main-layout.scss'
})
export class MainLayout {
  protected readonly authService = inject(AuthService);
  protected readonly themeService = inject(ThemeService);
  readonly Role = Role;
  readonly isMobile = toSignal(
    inject(BreakpointObserver).observe(MOBILE_QUERY).pipe(map(state => state.matches)),
    { initialValue: false }
  );
  /** Desktop: narrow icon rail or full width. */
  readonly sidenavCollapsed = signal(false);
  /** Mobile: drawer closed by default, opened by the menu button. */
  readonly drawerOpen = signal(false);
  readonly sidenavMode = computed<MatDrawerMode>(() => (this.isMobile() ? 'over' : 'side'));
  readonly sidenavOpened = computed(() => !this.isMobile() || this.drawerOpen());
  /** The icon rail only exists on desktop: the drawer always shows the labels. */
  readonly rail = computed(() => !this.isMobile() && this.sidenavCollapsed());
  private readonly realtime = inject(RealtimeService);
  private readonly notifications = inject(NotificationsService);
  protected readonly messaging = inject(MessagingService);
  protected readonly selection = inject(SelectionService);
  private readonly portfolio = inject(PortfolioStatusService);
  private readonly progress = inject(ProgressService);
  private readonly router = inject(Router);
  protected readonly guide = inject(GuideService);
  /** The "?" button replays the tour of the page, when it has one. */
  readonly hasTour = computed(() => this.guide.hasTour(this.path()));
  /** Path of the page shown, without query nor fragment. */
  readonly path = signal(this.router.url.split(/[?#]/)[0]);
  /** Pages that draw their own header (the platform home): no sidebar, no top bar, no footer. */
  readonly bare = computed(() => BARE_PATHS.includes(this.path()));
  /** The banner is everywhere except on the portfolio page, which shows the same thing in full. */
  readonly showPortfolioBanner = computed(() =>
    this.authService.role() === Role.FREELANCER && this.path() !== '/freelancer/portfolio');

  constructor() {
    // Signed in: one live connection, the notifications and the unread messages count
    effect(() => {
      const signedIn = this.authService.isAuthenticated();
      untracked(() => {
        if (signedIn) {
          void this.realtime.start();
          this.notifications.start();
          this.refreshUnreadMessages();
          const userId = this.authService.userId();
          if (this.authService.role() === Role.FREELANCER && userId) {
            // Membership: the « Examens » item and the « Rejoindre Khademni » buttons depend on it
            this.selection.loadMyMembership(userId).subscribe();
            // Under 80 %, the « Ce qui te manque » banner follows the freelancer everywhere
            this.portfolio.load(userId).subscribe();
          }
        } else {
          this.realtime.stop();
          this.notifications.stop();
          this.messaging.unreadTotal.set(0);
          this.selection.clearMyMembership();
          this.portfolio.clear();
          this.progress.clear();
        }
      });
    });
    const destroyRef = inject(DestroyRef);
    // Any navigation closes the drawer at once, without waiting for a lazy page to load
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd),
      takeUntilDestroyed(destroyRef)
    ).subscribe(event => this.path.set((event as NavigationEnd).urlAfterRedirects.split(/[?#]/)[0]));
    this.router.events.pipe(
      filter(event => event instanceof NavigationStart),
      takeUntilDestroyed(destroyRef)
    ).subscribe(() => this.drawerOpen.set(false));
    // Back to a wide screen: no drawer left open for the next time
    effect(() => {
      if (!this.isMobile()) untracked(() => this.drawerOpen.set(false));
    });
    this.realtime.events$.pipe(takeUntilDestroyed(destroyRef)).subscribe(event => {
      if (event.type === 'MESSAGE' && event.payload.senderId !== this.authService.userId()) {
        this.refreshUnreadMessages();
      }
    });
    // First visit of a key page: its bubble tour starts (once per user, remembered by the server)
    effect(() => {
      const path = this.path();
      const signedIn = this.authService.isAuthenticated();
      untracked(() => {
        if (signedIn) this.guide.visit(path); else this.guide.stop();
      });
    });
    this.realtime.connected$.pipe(takeUntilDestroyed(destroyRef)).subscribe(() => this.refreshUnreadMessages());
  }

  private refreshUnreadMessages(): void {
    if (this.authService.isAuthenticated()) {
      this.messaging.list().subscribe({ error: () => undefined });
    }
  }

  replayGuide(): void {
    this.guide.replay(this.path());
  }

  logout(): void {
    this.authService.logout();
  }

  getDashboardRoute(): string {
    return this.authService.getDashboardRoute();
  }

  toggleSidenav(): void {
    if (!this.authService.isAuthenticated()) return;
    if (this.isMobile()) {
      this.drawerOpen.update(v => !v);
    } else {
      this.sidenavCollapsed.update(v => !v);
    }
  }

  /** A link in the drawer closes it, even the link of the page already shown. */
  closeDrawer(): void {
    this.drawerOpen.set(false);
  }

  /** Touching the backdrop or pressing Escape closes the drawer: keep the state in step. */
  onSidenavOpenedChange(opened: boolean): void {
    if (this.isMobile()) this.drawerOpen.set(opened);
  }

  get clientNavItems() {
    return [
      { labelKey: 'SIDEBAR.HOME', icon: 'home', route: '/accueil' },
      { labelKey: 'SIDEBAR.DASHBOARD', icon: 'dashboard', route: '/client/dashboard' },
      { labelKey: 'SIDEBAR.MY_PROJECTS', icon: 'folder', route: '/client/projects' },
      { labelKey: 'SIDEBAR.NEW_PROJECT', icon: 'add_circle', route: '/client/create-project' },
      { labelKey: 'SIDEBAR.FREELANCERS', icon: 'people', route: '/client/freelancers' },
      { labelKey: 'SIDEBAR.MY_CONTRACTS', icon: 'description', route: '/client/contracts' },
      { labelKey: 'SIDEBAR.MESSAGES', icon: 'forum', route: '/messages' },
    ];
  }

  /** Admitted members (not founders, who have no métier) examine dossiers. */
  private isExaminer(): boolean {
    const m = this.selection.myMembership();
    return !!m && !m.founder;
  }

  get freelancerNavItems() {
    return [
      { labelKey: 'SIDEBAR.HOME', icon: 'home', route: '/accueil' },
      { labelKey: 'SIDEBAR.DASHBOARD', icon: 'dashboard', route: '/freelancer/dashboard' },
      { labelKey: 'SIDEBAR.SELECTION', icon: 'verified', route: '/freelancer/selection' },
      { labelKey: 'SIDEBAR.BROWSE_PROJECTS', icon: 'work', route: '/freelancer/projects' },
      { labelKey: 'SIDEBAR.MY_INVITATIONS', icon: 'mail', route: '/freelancer/invitations' },
      { labelKey: 'SIDEBAR.MY_APPLICATIONS', icon: 'list_alt', route: '/freelancer/applications' },
      { labelKey: 'SIDEBAR.MY_PORTFOLIO', icon: 'collections', route: '/freelancer/portfolio' },
      { labelKey: 'SIDEBAR.MY_CONTRACTS', icon: 'description', route: '/freelancer/contracts' },
      { labelKey: 'SIDEBAR.MESSAGES', icon: 'forum', route: '/messages' },
      // Admitted members examine the dossiers of their métier
      ...(this.isExaminer() ? [{ labelKey: 'SIDEBAR.EXAMINATIONS', icon: 'rule', route: '/selection/examens' }] : []),
    ];
  }

  get adminNavItems() {
    return [
      { labelKey: 'SIDEBAR.LIVE', icon: 'insights', route: '/admin/tableau-de-bord' },
      { labelKey: 'SIDEBAR.DASHBOARD', icon: 'dashboard', route: '/admin/dashboard' },
      { labelKey: 'SIDEBAR.USERS', icon: 'manage_accounts', route: '/admin/users' },
      { labelKey: 'SIDEBAR.PROJECTS', icon: 'folder', route: '/admin/projects' },
      { labelKey: 'SIDEBAR.APPLICATIONS', icon: 'list_alt', route: '/admin/applications' },
      { labelKey: 'SIDEBAR.CONTRACTS', icon: 'description', route: '/admin/contracts' },
      { labelKey: 'SIDEBAR.ADMIN_SELECTION', icon: 'verified', route: '/admin/selection' },
      { labelKey: 'SIDEBAR.EXAMINATIONS', icon: 'rule', route: '/selection/examens' },
      { labelKey: 'SIDEBAR.MESSAGES', icon: 'forum', route: '/messages' },
    ];
  }

  get currentNavItems() {
    const role = this.authService.role();
    if (role === Role.CLIENT) return this.clientNavItems;
    if (role === Role.FREELANCER) return this.freelancerNavItems;
    if (role === Role.ADMIN) return this.adminNavItems;
    return [];
  }
}

