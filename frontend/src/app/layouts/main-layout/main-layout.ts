import { Component, DestroyRef, computed, effect, inject, signal, untracked } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { BreakpointObserver } from '@angular/cdk/layout';
import { NavigationEnd, Router, RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { filter, map } from 'rxjs';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatDividerModule } from '@angular/material/divider';
import { MatTooltipModule } from '@angular/material/tooltip';
import { TranslateModule } from '@ngx-translate/core';
import { AuthService } from '../../core/services/auth.service';
import { ThemeService } from '../../core/services/theme.service';
import { Role } from '../../core/models/user.model';
import { LogoComponent } from '../../shared/components/logo/logo';
import { RealtimeService } from '../../core/services/realtime.service';
import { NotificationsService } from '../../core/services/notifications.service';
import { MessagingService } from '../../core/services/messaging.service';
import { SelectionService } from '../../core/services/selection.service';
import { PortfolioStatusService } from '../../core/services/portfolio-status.service';
import { ProgressService } from '../../core/services/progress.service';
import { PortfolioBannerComponent } from '../../shared/components/portfolio-banner/portfolio-banner';
import { GuideBubbleComponent } from '../../shared/components/guide-bubble/guide-bubble';
import { GuideService } from '../../core/services/guide.service';
import { ShellComponent } from '../../shared/identite/shell';

/** Phones: the public navigation keeps only the logo and its menu. */
export const MOBILE_QUERY = '(max-width: 767.98px)';

/**
 * Pages that draw their own header for a visitor (see docs/design/khademni-plateforme-recit.html).
 * Signed in, they live in the frame of the connected pages like the others.
 */
export const BARE_PATHS = ['/accueil'];

@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [
    CommonModule, RouterOutlet, RouterLink, RouterLinkActive,
    MatIconModule, MatMenuModule, MatDividerModule, MatTooltipModule,
    TranslateModule,
    LogoComponent, PortfolioBannerComponent, GuideBubbleComponent, ShellComponent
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
  private readonly realtime = inject(RealtimeService);
  private readonly notifications = inject(NotificationsService);
  protected readonly messaging = inject(MessagingService);
  protected readonly selection = inject(SelectionService);
  private readonly portfolio = inject(PortfolioStatusService);
  private readonly progress = inject(ProgressService);
  private readonly router = inject(Router);
  protected readonly guide = inject(GuideService);
  /** Path of the page shown, without query nor fragment. */
  readonly path = signal(this.router.url.split(/[?#]/)[0]);
  /** A visitor on the platform home: the page draws its own header, no frame, no footer. */
  readonly bare = computed(() => !this.authService.isAuthenticated() && BARE_PATHS.includes(this.path()));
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
    // The path of the page shown (the frame and the banner depend on it)
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd),
      takeUntilDestroyed(destroyRef)
    ).subscribe(event => this.path.set((event as NavigationEnd).urlAfterRedirects.split(/[?#]/)[0]));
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
}

