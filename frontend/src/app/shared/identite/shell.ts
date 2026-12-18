import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { BreakpointObserver } from '@angular/cdk/layout';
import { NgTemplateOutlet } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { MatMenuModule } from '@angular/material/menu';
import { MatDividerModule } from '@angular/material/divider';
import { MatTooltipModule } from '@angular/material/tooltip';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { filter, map } from 'rxjs';
import { Role } from '../../core/models/user.model';
import { AuthService } from '../../core/services/auth.service';
import { GuideService } from '../../core/services/guide.service';
import { MessagingService } from '../../core/services/messaging.service';
import { SelectionService } from '../../core/services/selection.service';
import { ThemeService } from '../../core/services/theme.service';
import { NotificationBellComponent } from '../components/notification-bell/notification-bell';
import { IconeComponent, IconeNom } from '../gravure/icone';
import { SceneComponent } from './scene';
import { prenom } from './espace';
import { LogoComponent } from './logo';
import {
  LienNav, actionDuRole, estActif, liensPrincipaux, navigationDuRole, sceneDeLaPage
} from './navigation';

/** Below this width the sidebar becomes a bar at the bottom of the screen. */
export const SHELL_MOBILE_QUERY = '(max-width: 899.98px)';

/** An entry of the phone's account menu: a page or a sub-page (no icon). */
interface LienMenu { cle: string; route: string; fragment?: string; icone?: IconeNom; }

/**
 * The frame of every connected page (docs/design/DESIGN.md, « Identité renforcée »): the floating ink
 * sidebar with the navigation of the role, the floating top bar (search, language, bell, main button),
 * the engraved scene of the space, and the content laid on the grid with the « fil du voyage ».
 * On a phone, the five main links go to a bar at the bottom and the rest to the avatar's menu.
 */
@Component({
  selector: 'kh-shell',
  standalone: true,
  imports: [
    NgTemplateOutlet, FormsModule, RouterLink, RouterLinkActive, MatMenuModule, MatDividerModule, MatTooltipModule,
    TranslateModule, IconeComponent, SceneComponent, LogoComponent, NotificationBellComponent
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './shell.html',
  styleUrl: './shell.scss'
})
export class ShellComponent {
  protected readonly auth = inject(AuthService);
  protected readonly theme = inject(ThemeService);
  private readonly messaging = inject(MessagingService);
  private readonly selection = inject(SelectionService);
  private readonly guide = inject(GuideService);
  private readonly router = inject(Router);
  private readonly translate = inject(TranslateService);

  readonly mobile = toSignal(
    inject(BreakpointObserver).observe(SHELL_MOBILE_QUERY).pipe(map(s => s.matches)), { initialValue: false });

  /** Path of the page shown, without query nor fragment. */
  readonly path = signal(this.router.url.split(/[?#]/)[0]);
  recherche = '';

  /** Admitted members (not founders, who have no métier) examine dossiers. */
  private readonly examinateur = computed(() => {
    const m = this.selection.myMembership();
    return !!m && !m.founder;
  });
  readonly groupes = computed(() => navigationDuRole(this.auth.role(), { examinateur: this.examinateur() }));
  readonly principaux = computed(() => liensPrincipaux(this.groupes()));
  /** Phone: the pages that are not in the bottom bar, with the sub-pages of each entry. */
  readonly autresLiens = computed<LienMenu[]>(() => {
    const bas = new Set(this.principaux());
    return this.groupes().flatMap(g => g.liens).flatMap(l => [
      ...(l.route && !bas.has(l) ? [{ cle: l.cle, route: l.route, fragment: l.fragment, icone: l.icone }] : []),
      ...(l.enfants ?? []).filter(e => e.route !== l.route).map(e => ({ cle: e.cle, route: e.route }))
    ]);
  });
  readonly scene = computed(() => sceneDeLaPage(this.auth.role(), this.path()));
  /**
   * The home page writes its title on the sky of the scene, as the reference (khademni-identite-accueil.html):
   * « La traversée », « Accueil », a short sentence; the cards only overlap the bottom of the sea.
   */
  readonly accueil = computed(() => this.path() === '/accueil');
  readonly prenom = computed(() => prenom(this.auth.currentUser()?.name));
  readonly action = computed(() => actionDuRole(this.auth.role()));
  readonly nonLus = this.messaging.unreadTotal;
  readonly aUnGuide = computed(() => this.guide.hasTour(this.path()));

  readonly initiales = computed(() => (this.auth.currentUser()?.name ?? '').split(/\s+/).filter(Boolean)
    .map(w => w[0]).join('').toUpperCase().slice(0, 2) || 'K');

  /** « Membre · Promotion Djerba » for an admitted freelancer, the role otherwise. */
  readonly roleTexte = computed(() => {
    this.theme.lang();
    const role = this.auth.role();
    const promotion = role === Role.FREELANCER ? this.selection.myMembership()?.promotion?.name : null;
    return promotion
      ? this.translate.instant('KH.USER.MEMBER_PROMO', { name: promotion })
      : this.translate.instant('ROLES.' + role);
  });

  constructor() {
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      takeUntilDestroyed(inject(DestroyRef))
    ).subscribe(e => this.path.set(e.urlAfterRedirects.split(/[?#]/)[0]));
  }

  estActif(lien: LienNav): boolean {
    return estActif(lien, this.path());
  }

  /** The search of the top bar looks on the home page (offers and missions). */
  chercher(event: Event): void {
    event.preventDefault();
    const q = this.recherche.trim();
    void this.router.navigate(['/accueil'], { queryParams: { q: q || null }, queryParamsHandling: 'merge' });
  }

  rejouerGuide(): void {
    this.guide.replay(this.path());
  }

  deconnexion(): void {
    this.auth.logout();
  }

  /** The skip link moves the focus to the content, without changing the URL. */
  allerAuContenu(event: Event): void {
    event.preventDefault();
    document.getElementById('kh-contenu')?.focus();
  }
}
