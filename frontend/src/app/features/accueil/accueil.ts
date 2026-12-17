import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { BreakpointObserver } from '@angular/cdk/layout';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatDividerModule } from '@angular/material/divider';
import { TranslateModule } from '@ngx-translate/core';
import { Subscription, map } from 'rxjs';
import { NgTemplateOutlet } from '@angular/common';
import { Dossier, Trade } from '../../core/models/selection.model';
import { Project } from '../../core/models/project.model';
import { Author, Banner, BannerTone, FeedPost, Offer, POST_MAX_LENGTH, Story } from '../../core/models/social.model';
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
import { LogoComponent } from '../../shared/identite/logo';
import { BlocComponent } from '../../shared/identite/bloc';
import { CarrouselComponent } from '../../shared/identite/carrousel';
import {
  CarteEtat, CarteMembreComponent, IconeComponent, IconeNom, MotifComponent, SceneIleComponent, SceneRivageComponent,
  LisiereComponent
} from '../../shared/gravure';

/** Open missions shown in the right column. */
export const MISSIONS_SHOWN = 3;

/** The tabs of the home page once signed in. */
export type Onglet = 'pour-toi' | 'abonnements' | 'offres';

/** Pastel grounds of the stories' initials (docs/design/khademni-identite-accueil.html). */
const PASTELS = ['#C9D3EA', '#EAD7B0', '#D6E2CF', '#F0D6C8', '#DDD5EC'];

/** The engraving of a banner of « À la une », by its colour. */
const GRAVURE_UNE: Record<BannerTone, IconeNom> = { NUIT: 'lighthouse', COBALT: 'seal', SABLE: 'island' };

/**
 * Platform home, told as a voyage (docs/design/khademni-plateforme-recit.html): the shore (header
 * and hero laid on the sky of the gravure), the offers laid on the sea, the wave, « La traversée »
 * (the feed, with « Ta carte Khademni » first in the right column), then the island.
 * A visitor reads it all but cannot publish nor contact: « Rejoindre Khademni » instead.
 */
@Component({
  selector: 'app-accueil',
  standalone: true,
  imports: [
    FormsModule, RouterLink, MatIconModule, MatMenuModule, MatDividerModule, TranslateModule,
    FreelancerAvatarComponent, NotificationBellComponent, AmountPipe, LocalizedPipe,
    OfferCardComponent, PostCardComponent, MessagesDockComponent,
    SceneRivageComponent, SceneIleComponent, LisiereComponent, MotifComponent, IconeComponent, CarteMembreComponent, LogoComponent,
    BlocComponent, CarrouselComponent, NgTemplateOutlet
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './accueil.html',
  styleUrls: ['./accueil.scss', './haut-fil.scss']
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
  private readonly destroyRef = inject(DestroyRef);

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
  /** Who sailed today (signed in only). */
  readonly stories = signal<Story[]>([]);
  /** « À la une », chosen by the admin (signed in only). */
  readonly bannieres = signal<Banner[]>([]);
  readonly offersLoaded = signal(false);

  /** « Pour toi » (everybody), « Abonnements » (people followed), « Offres des membres ». */
  readonly onglet = signal<Onglet>('pour-toi');
  readonly onglets: { id: Onglet; cle: string; icone: IconeNom }[] = [
    { id: 'pour-toi', cle: 'KH.ACCUEIL.POUR_TOI', icone: 'sail' },
    { id: 'abonnements', cle: 'KH.ACCUEIL.ABONNEMENTS', icone: 'people' },
    { id: 'offres', cle: 'KH.ACCUEIL.OFFRES', icone: 'lighthouse' }
  ];
  private feedRequest?: Subscription;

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

  /**
   * « Ta carte Khademni »: open for a member, greyed for a candidate, empty for a visitor.
   * None for a company or an admin, nor while the membership is still unknown.
   */
  readonly carte = computed<CarteEtat | null>(() => {
    if (!this.signedIn()) return 'visiteur';
    if (!this.isFreelancer()) return null;
    const m = this.membership();
    if (m === undefined) return null;
    return m ? 'membre' : 'candidat';
  });

  /** « Bon retour à bord, Salma. »: the first name only. */
  readonly firstName = computed(() => (this.auth.currentUser()?.name ?? '').trim().split(/\s+/)[0] ?? '');

  readonly perks: { key: string; icon: IconeNom }[] = [
    { key: 'RESERVED', icon: 'island' },
    { key: 'PROTECTED', icon: 'shield' },
    { key: 'REPUTATION', icon: 'seal' },
    { key: 'DIRECT', icon: 'message' }
  ];

  /** Dépose ton travail → Deux membres l'examinent → Ta carte est ouverte. */
  readonly etapes: { key: string; icon: IconeNom }[] = [
    { key: 'WORK', icon: 'sail' },
    { key: 'REVIEW', icon: 'lighthouse' },
    { key: 'CARD', icon: 'card' }
  ];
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
    // A search shows the offers: in their tab once signed in
    if (this.query() && this.signedIn()) this.onglet.set('offres');
    // The search of the frame's top bar lands here with a new « q », without reloading the page
    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(p => {
      const q = p.get('q') ?? '';
      if (q === this.query()) return;
      this.query.set(q);
      this.searchText = q;
      if (q && this.signedIn()) this.choisirOnglet('offres');
      this.loadOffers();
    });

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
    if (this.signedIn()) {
      this.social.stories().subscribe({ next: s => this.stories.set(s), error: () => undefined });
      this.social.une().subscribe({ next: b => this.bannieres.set(b), error: () => undefined });
    }
    const userId = this.auth.userId();
    if (this.isFreelancer() && userId) {
      this.selection.loadMyMembership(userId).subscribe({ error: () => undefined });
    }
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
    this.feedRequest = this.social.feed(before, 10, this.onglet() === 'abonnements').subscribe({
      next: page => {
        this.posts.update(list => (more ? [...list, ...page.items] : page.items));
        this.hasMore.set(page.hasMore);
        this.feedLoading.set(false);
      },
      error: () => this.feedLoading.set(false)
    });
  }

  /** Changing tab drops the page being loaded: the answer of the other tab must not land here. */
  choisirOnglet(onglet: Onglet): void {
    if (onglet === this.onglet()) return;
    this.onglet.set(onglet);
    if (onglet === 'offres') return;
    this.feedRequest?.unsubscribe();
    this.feedLoading.set(false);
    this.posts.set([]);
    this.hasMore.set(false);
    this.loadFeed();
  }

  /** Arrows, Home and End move between the tabs (WAI-ARIA tabs pattern), in the reading direction. */
  ongletClavier(event: KeyboardEvent): void {
    const ids = this.onglets.map(o => o.id);
    const i = ids.indexOf(this.onglet());
    const rtl = this.theme.dir() === 'rtl';
    const next: Record<string, number> = {
      ArrowRight: rtl ? i - 1 : i + 1, ArrowLeft: rtl ? i + 1 : i - 1, Home: 0, End: ids.length - 1
    };
    if (!(event.key in next)) return;
    event.preventDefault();
    const target = ids[(next[event.key] + ids.length) % ids.length];
    this.choisirOnglet(target);
    document.getElementById('onglet-' + target)?.focus();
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
    if (this.signedIn()) this.choisirOnglet('offres');
    document.getElementById(this.signedIn() ? 'panneau-accueil' : 'offres')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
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

  /** The heart of an offer, the same in the row and in the « Offres » tab. */
  onSaved(change: { id: number; saved: boolean }): void {
    this.offers.update(list => list.map(o => (o.id === change.id ? { ...o, saved: change.saved } : o)));
  }

  /** A text of a banner in the interface language; the French one when the admin wrote no Arabic. */
  texte(b: Banner, champ: 'kicker' | 'title' | 'text' | 'cta'): string {
    const ar = b[`${champ}Ar`];
    return this.theme.lang() === 'ar' && ar ? ar : b[`${champ}Fr`];
  }

  gravureUne(tone: BannerTone): IconeNom {
    return GRAVURE_UNE[tone];
  }

  /** The links of the banners are paths of Khademni, with their query and fragment: the router opens them. */
  ouvrir(event: MouseEvent, link: string): void {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    this.router.navigateByUrl(link);
  }

  pastel(id: number): string {
    return PASTELS[id % PASTELS.length];
  }

  /** « Ton récit »: the composer, in « Pour toi » when another tab is open. */
  ecrireRecit(): void {
    if (this.onglet() === 'offres') this.choisirOnglet('pour-toi');
    setTimeout(() => {
      const zone = document.getElementById('composer-text');
      zone?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      zone?.focus({ preventScroll: true });
    });
  }

  /** « Tout voir » of the offers row: the « Offres des membres » tab. */
  voirOffres(): void {
    this.choisirOnglet('offres');
    setTimeout(() => document.getElementById('panneau-accueil')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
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

  /** « Voir ma carte »: down to the card, focus on it for keyboard and screen readers. */
  seeCard(event: Event): void {
    event.preventDefault();
    const card = document.getElementById('carte');
    if (!card) return;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    card.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    card.focus({ preventScroll: true });
  }

  logout(): void {
    this.auth.logout();
  }
}
