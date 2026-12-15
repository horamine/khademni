import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BreakpointObserver } from '@angular/cdk/layout';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatDividerModule } from '@angular/material/divider';
import { TranslateModule } from '@ngx-translate/core';
import { map } from 'rxjs';
import { Dossier, Trade } from '../../core/models/selection.model';
import { Project } from '../../core/models/project.model';
import { Author, FeedPost, Offer, POST_MAX_LENGTH } from '../../core/models/social.model';
import { Role } from '../../core/models/user.model';
import { AuthService } from '../../core/services/auth.service';
import { MessagingService } from '../../core/services/messaging.service';
import { ProjectService } from '../../core/services/project.service';
import { SelectionService } from '../../core/services/selection.service';
import { SocialService } from '../../core/services/social.service';
import { ThemeService } from '../../core/services/theme.service';
import { UserService } from '../../core/services/user.service';
import { FreelancerAvatarComponent } from '../../shared/components/freelancer-avatar/freelancer-avatar';
import { NotificationBellComponent } from '../../shared/components/notification-bell/notification-bell';
import { AmountPipe } from '../../shared/pipes/amount.pipe';
import { LocalizedPipe } from '../../shared/pipes/localized.pipe';
import { MessagesDockComponent } from './messages-dock';
import { OfferCardComponent } from './offer-card';
import { PostCardComponent } from './post-card';
import { candidacyStep } from './candidacy';

/** Open missions shown in the right column. */
export const MISSIONS_SHOWN = 3;

/**
 * Platform home, after docs/design/khademni-plateforme.html: white header with the search,
 * the métiers, the dark banner, « Offres des membres », the feed, the right column (open
 * missions, « À suivre », « Ta candidature ») and the « Messages » panel.
 * A visitor reads it all but cannot publish nor contact: « Rejoindre Khademni » instead.
 */
@Component({
  selector: 'app-accueil',
  standalone: true,
  imports: [
    FormsModule, RouterLink, MatIconModule, MatMenuModule, MatDividerModule, TranslateModule,
    FreelancerAvatarComponent, NotificationBellComponent, AmountPipe, LocalizedPipe,
    OfferCardComponent, PostCardComponent, MessagesDockComponent
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './accueil.html',
  styleUrl: './accueil.scss'
})
export class AccueilComponent implements OnInit {
  protected readonly auth = inject(AuthService);
  protected readonly theme = inject(ThemeService);
  protected readonly messaging = inject(MessagingService);
  private readonly social = inject(SocialService);
  private readonly selection = inject(SelectionService);
  private readonly projects = inject(ProjectService);
  private readonly users = inject(UserService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly Role = Role;
  readonly maxPost = POST_MAX_LENGTH;
  readonly signedIn = this.auth.isAuthenticated;
  readonly isClient = computed(() => this.auth.role() === Role.CLIENT);
  readonly isFreelancer = computed(() => this.auth.role() === Role.FREELANCER);
  readonly isAdmin = computed(() => this.auth.role() === Role.ADMIN);
  readonly wide = toSignal(inject(BreakpointObserver).observe('(min-width: 1100px)').pipe(map(s => s.matches)),
    { initialValue: true });

  readonly trades = signal<Trade[]>([]);
  /** Code of the métier chosen in the bar (null: all). */
  readonly activeTrade = signal<string | null>(null);
  readonly query = signal('');
  searchText = '';

  readonly offers = signal<Offer[]>([]);
  readonly offersLoaded = signal(false);

  readonly posts = signal<FeedPost[]>([]);
  readonly hasMore = signal(false);
  readonly feedLoading = signal(false);
  draft = '';
  readonly publishing = signal(false);

  readonly missions = signal<Project[]>([]);
  readonly companies = signal<Record<number, string>>({});
  readonly suggestions = signal<Author[]>([]);
  readonly dossier = signal<Dossier | null | undefined>(undefined);
  readonly membership = this.selection.myMembership;

  readonly visibleMissions = computed(() => {
    const code = this.activeTrade();
    const words = this.query().trim().toLowerCase();
    return this.missions()
      .filter(p => !code || p.tradeCode === code)
      .filter(p => !words || `${p.title} ${p.description}`.toLowerCase().includes(words))
      .slice(0, MISSIONS_SHOWN);
  });

  readonly candidacy = computed(() => candidacyStep(this.dossier(), this.membership()));
  readonly initials = computed(() => (this.auth.currentUser()?.name ?? '').split(/\s+/).filter(Boolean)
    .map(w => w[0]).join('').toUpperCase().slice(0, 2) || 'K');
  readonly missionsRoute = computed(() => {
    if (this.isFreelancer()) return '/freelancer/projects';
    if (this.isClient()) return '/client/projects';
    if (this.isAdmin()) return '/admin/projects';
    return '/register';
  });
  readonly offersRoute = computed(() => (this.isClient() ? '/client/freelancers' : null));

  ngOnInit(): void {
    const params = this.route.snapshot.queryParamMap;
    this.activeTrade.set(params.get('metier'));
    this.query.set(params.get('q') ?? '');
    this.searchText = this.query();

    this.selection.trades().subscribe({ next: t => this.trades.set(t.filter(x => x.active)), error: () => undefined });
    this.loadOffers();
    this.loadFeed();
    this.projects.getOpen().subscribe({
      next: list => {
        this.missions.set([...list].sort((a, b) => (b.id ?? 0) - (a.id ?? 0)));
        this.loadCompanies(list);
      },
      error: () => undefined
    });
    this.social.suggestions(3).subscribe({ next: s => this.suggestions.set(s), error: () => undefined });
    if (this.isFreelancer()) {
      this.selection.myDossiers().subscribe({
        next: list => this.dossier.set(list[0] ?? null),
        error: () => this.dossier.set(null)
      });
    }
  }

  /** Company names need an account: a visitor sees the missions without them. */
  private loadCompanies(list: Project[]): void {
    const ids = [...new Set(list.map(p => p.clientId).filter((id): id is number => !!id))].slice(0, 200);
    if (!this.signedIn() || ids.length === 0) return;
    this.users.companies(ids).subscribe({ next: c => this.companies.set(c), error: () => undefined });
  }

  loadOffers(): void {
    this.social.offers(this.activeTrade(), this.query(), 8).subscribe({
      next: o => { this.offers.set(o); this.offersLoaded.set(true); },
      error: () => this.offersLoaded.set(true)
    });
  }

  loadFeed(more = false): void {
    if (this.feedLoading()) return;
    this.feedLoading.set(true);
    const before = more ? this.posts().at(-1)?.id : null;
    this.social.feed(before).subscribe({
      next: page => {
        this.posts.update(list => (more ? [...list, ...page.items] : page.items));
        this.hasMore.set(page.hasMore);
        this.feedLoading.set(false);
      },
      error: () => this.feedLoading.set(false)
    });
  }

  selectTrade(code: string | null): void {
    this.activeTrade.set(code);
    this.syncUrl();
    this.loadOffers();
  }

  search(): void {
    this.query.set(this.searchText.trim());
    this.syncUrl();
    this.loadOffers();
    document.getElementById('offres')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  private syncUrl(): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { metier: this.activeTrade() || null, q: this.query() || null },
      queryParamsHandling: 'merge',
      replaceUrl: true
    });
  }

  publish(): void {
    const text = this.draft.trim();
    if (!text || this.publishing()) return;
    this.publishing.set(true);
    this.social.publish(text).subscribe({
      next: post => {
        this.publishing.set(false);
        this.draft = '';
        this.posts.update(list => [post, ...list]);
      },
      error: () => this.publishing.set(false)
    });
  }

  /** « Contacter » / « Envoyer un message »: the direct conversation, on the Messages page. */
  contact(userId: number): void {
    if (!this.signedIn()) {
      this.router.navigate(['/register']);
      return;
    }
    this.messaging.openDirect(userId).subscribe(c => this.router.navigate(['/messages', c.id]));
  }

  onPostChanged(post: FeedPost): void {
    this.posts.update(list => list.map(p => (p.id === post.id ? post : p)));
  }

  onPostRemoved(id: number): void {
    this.posts.update(list => list.filter(p => p.id !== id));
  }

  /** Following someone shows on all their publications and takes them out of « À suivre ». */
  onFollowChange(change: { userId: number; following: boolean }): void {
    this.posts.update(list => list.map(p => (p.author.id === change.userId ? { ...p, following: change.following } : p)));
    if (change.following) {
      this.suggestions.update(list => list.filter(a => a.id !== change.userId));
    }
  }

  follow(author: Author): void {
    if (!this.signedIn()) {
      this.router.navigate(['/register']);
      return;
    }
    this.social.setFollowing(author.id, true).subscribe(() => this.onFollowChange({ userId: author.id, following: true }));
  }

  companyOf(p: Project): string | null {
    return p.clientId ? this.companies()[p.clientId] ?? null : null;
  }

  tradeOf(code: string | null | undefined): Trade | undefined {
    return code ? this.trades().find(t => t.code === code) : undefined;
  }

  initialsOf(name: string | null | undefined): string {
    return (name ?? '').split(/\s+/).filter(Boolean).map(w => w[0]).join('').toUpperCase().slice(0, 2) || 'K';
  }

  logout(): void {
    this.auth.logout();
  }
}
