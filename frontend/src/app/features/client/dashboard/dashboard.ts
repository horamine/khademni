import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { TranslateModule } from '@ngx-translate/core';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { ProjectService } from '../../../core/services/project.service';
import { AuthService } from '../../../core/services/auth.service';
import { InvitationService } from '../../../core/services/invitation.service';
import { ContractService } from '../../../core/services/contract.service';
import { ProgressService } from '../../../core/services/progress.service';
import { MessagingService } from '../../../core/services/messaging.service';
import { Project, ProjectStatus } from '../../../core/models/project.model';
import { Contract, ContractStatus } from '../../../core/models/application.model';
import { Invitation } from '../../../core/models/invitation.model';
import { ChecklistStep, clientChecklist, SHORTLIST_SEEN_KEY } from '../../../core/onboarding/start-checklist';
import { percent } from '../../../core/utils/histogram';
import { StartChecklistComponent } from '../../../shared/components/start-checklist/start-checklist';
import { QuickAction, QuickActionsComponent } from '../../../shared/components/quick-actions/quick-actions';
import { ActivityChartComponent, StatusFilter } from '../../../shared/components/activity-chart/activity-chart';
import { StatRingComponent } from '../../../shared/components/stat-ring/stat-ring';
import { AmountPipe } from '../../../shared/pipes/amount.pipe';
import { LocalDatePipe } from '../../../shared/pipes/local-date.pipe';
import { statusTone } from '../../../shared/utils/brand-colors';
import { ApplicationService } from '../../../core/services/application.service';
import { ProfileService } from '../../../core/services/profile.service';
import { MatchService } from '../../../core/services/match.service';
import { RecommendedFreelancer } from '../../../core/models/match.model';
import { Governorate } from '../../../core/models/profile.model';
import { CarrouselComponent } from '../../../shared/identite/carrousel';
import { MatchScoreBadgeComponent } from '../../../shared/components/match-score-badge/match-score-badge';
import { SelectionService } from '../../../core/services/selection.service';
import { ThemeService } from '../../../core/services/theme.service';
import { Application, ApplicationStatus } from '../../../core/models/application.model';
import { FreelancerCard } from '../../../core/models/profile.model';
import { Trade } from '../../../core/models/selection.model';
import { LocalizedPipe } from '../../../shared/pipes/localized.pipe';
import { BlocComponent } from '../../../shared/identite/bloc';
import { RouteComponent } from '../../../shared/identite/route';
import { IconeComponent } from '../../../shared/gravure';
import { avancement, echeances, initiales, isole, montantProtege } from '../../../shared/identite/espace';

const FILLED: (ProjectStatus | undefined)[] = [ProjectStatus.IN_PROGRESS, ProjectStatus.COMPLETED, ProjectStatus.CLOSED];
const STARTED: (ContractStatus | undefined)[] = [ContractStatus.ACTIVE, ContractStatus.COMPLETED];

/** Applications read for the table and the candidates: the open missions, the latest first. */
const OPEN_READ = 5;

/**
 * « Ton port », the company space (docs/design/khademni-identite-entreprise.html): four key figures,
 * the missions with their applications, the candidates of the latest open mission, the protected
 * payment and talents to discover. Everything comes from the API. It keeps what the dashboard had:
 * quick actions, start checklist, projects over time and the rings.
 */
/** A card of « Talents recommandés ». */
export interface TalentCarte {
  id: number;
  nom: string;
  metier: string | null;
  ville: Governorate | null;
  competences: string[];
  /** Average rating, when the member has reviews. */
  note: number | null;
  tarif: number | null;
  photo: string | null;
  /** Match score with the mission, when proposed for one. */
  score: number | null;
}

@Component({
  selector: 'app-client-dashboard',
  standalone: true,
  imports: [
    AmountPipe, LocalDatePipe, LocalizedPipe, RouterLink, MatButtonModule, MatProgressSpinnerModule,
    TranslateModule, StartChecklistComponent, QuickActionsComponent, ActivityChartComponent, StatRingComponent,
    BlocComponent, RouteComponent, IconeComponent, CarrouselComponent, MatchScoreBadgeComponent
  ],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss'
})
export class ClientDashboardComponent implements OnInit {
  private readonly projectService = inject(ProjectService);
  private readonly auth = inject(AuthService);
  private readonly invitationService = inject(InvitationService);
  private readonly contractService = inject(ContractService);
  private readonly progress = inject(ProgressService);
  private readonly messaging = inject(MessagingService);
  private readonly applicationService = inject(ApplicationService);
  private readonly profiles = inject(ProfileService);
  private readonly selection = inject(SelectionService);
  private readonly theme = inject(ThemeService);
  private readonly match = inject(MatchService);
  protected readonly user = this.auth.currentUser;
  readonly Statut = ProjectStatus;

  readonly loading = signal(true);
  readonly projects = signal<Project[]>([]);
  readonly invitations = signal<Invitation[]>([]);
  readonly contracts = signal<Contract[]>([]);
  readonly recentProjects = computed(() => this.projects().slice(0, 5));
  /** Applications received, by project (the open missions only). */
  readonly candidatures = signal<Record<number, Application[]>>({});
  readonly trades = signal<Trade[]>([]);
  readonly talents = signal<FreelancerCard[]>([]);
  /** Freelancers the matching proposes for the latest open mission (null while unknown). */
  readonly recommandes = signal<RecommendedFreelancer[] | null>(null);
  /**
   * « Talents recommandés »: for the latest open mission when the matching proposes someone,
   * the best rated members otherwise.
   */
  readonly talentsRecommandes = computed<{ mission: Project | null; cartes: TalentCarte[] }>(() => {
    const mission = this.ouvertes()[0] ?? null;
    const recs = this.recommandes();
    if (mission && recs && recs.length > 0) {
      return {
        mission,
        cartes: recs.map(r => ({
          id: r.freelancerId, nom: r.name, metier: null, ville: null, competences: r.skills.slice(0, 2),
          note: null, tarif: r.dailyRate, photo: null, score: r.matchScore
        }))
      };
    }
    return {
      mission: null,
      cartes: this.talents().map(t => ({
        id: t.id, nom: t.name, metier: t.jobTitle, ville: t.city, competences: t.jobTitle ? [] : t.skills.slice(0, 2),
        note: t.ratingCount > 0 ? t.ratingAverage : null, tarif: t.dailyRate, photo: t.photoUrl, score: null
      }))
    };
  });
  /** « now » of the page: the tests set it. */
  readonly now = signal(new Date());

  readonly ouvertes = computed(() => this.projects().filter(p => p.status === ProjectStatus.OPEN));
  readonly recues = computed(() => Object.values(this.candidatures()).flat());
  readonly nouvelles = computed(() => this.recues().filter(a => a.status === ApplicationStatus.PENDING).length);
  readonly enCours = computed(() => this.contracts().filter(c => c.status === ContractStatus.ACTIVE));
  readonly protege = computed(() => montantProtege(this.contracts()));
  readonly prochaineLivraison = computed(() => echeances(this.contracts(), this.now(), 1)[0] ?? null);
  /** The latest open mission that received applications, and its three best candidates. */
  readonly candidatsPour = computed(() => {
    for (const p of this.ouvertes()) {
      const apps = (this.candidatures()[p.id!] ?? []).filter(a => a.status !== ApplicationStatus.REJECTED);
      if (apps.length) {
        const meilleurs = [...apps].sort((a, b) => (b.matchScore ?? -1) - (a.matchScore ?? -1)).slice(0, 3);
        return { projet: p, candidats: meilleurs, total: apps.length };
      }
    }
    return null;
  });
  /** The first mission in progress: its money is set aside until the delivery is accepted. */
  readonly paiement = computed(() => this.enCours()[0] ?? null);

  readonly initiales = initiales;
  readonly isole = isole;
  /** null until the facts are loaded; hidden once every step is done. */
  readonly checklist = signal<ChecklistStep[] | null>(null);

  readonly actions = computed<QuickAction[]>(() => [
    { labelKey: 'DASHBOARD.ACTIONS.PUBLISH', icon: 'add_circle', route: '/client/create-project', tone: 'safran' },
    { labelKey: 'DASHBOARD.ACTIONS.FIND', icon: 'person_search', route: '/client/freelancers' },
    { labelKey: 'DASHBOARD.ACTIONS.CONTRACTS', icon: 'description', route: '/client/contracts' },
    { labelKey: 'DASHBOARD.ACTIONS.MESSAGES', icon: 'forum', route: '/messages', badge: this.messaging.unreadTotal() }
  ]);

  readonly chartItems = computed(() => this.projects().map(p => ({ date: p.createdAt, status: p.status })));
  readonly statusFilters: StatusFilter[] = [
    { labelKey: 'STATUS.OPEN', statuses: [ProjectStatus.OPEN] },
    { labelKey: 'STATUS.IN_PROGRESS', statuses: [ProjectStatus.IN_PROGRESS] },
    { labelKey: 'STATUS.COMPLETED', statuses: [ProjectStatus.COMPLETED, ProjectStatus.CLOSED] },
    { labelKey: 'STATUS.CANCELLED', statuses: [ProjectStatus.CANCELLED] }
  ];

  /** Invitations accepted among those answered or not. */
  readonly acceptanceRate = computed(() => percent(
    this.invitations().filter(i => i.status === 'ACCEPTED').length, this.invitations().length));
  /** Projects that found their freelancer. */
  readonly filledRate = computed(() => percent(
    this.projects().filter(p => FILLED.includes(p.status)).length,
    this.projects().filter(p => p.status !== ProjectStatus.CANCELLED).length));
  readonly startedMissions = computed(() => this.contracts().filter(c => STARTED.includes(c.status)));
  readonly completedRate = computed(() => percent(
    this.startedMissions().filter(c => c.status === ContractStatus.COMPLETED).length, this.startedMissions().length));

  ngOnInit(): void {
    const clientId = this.auth.userId();
    forkJoin({
      projects: this.projectService.getMyProjects().pipe(catchError(() => of([] as Project[]))),
      seen: this.progress.load(),
      invitations: this.invitationService.sentByMe().pipe(catchError(() => of([] as Invitation[]))),
      contracts: clientId ? this.contractService.getByClient(clientId).pipe(catchError(() => of([] as Contract[]))) : of([] as Contract[])
    }).subscribe(({ projects, seen, invitations, contracts }) => {
      this.projects.set(projects);
      this.invitations.set(invitations);
      this.contracts.set(contracts);
      const steps = clientChecklist({
        hasProject: projects.length > 0,
        firstProjectId: projects[0]?.id ?? null,
        shortlistSeen: seen.has(SHORTLIST_SEEN_KEY),
        hasInvitation: invitations.length > 0,
        hasContract: contracts.some(c => c.status !== ContractStatus.CANCELLED && c.status !== ContractStatus.REJECTED)
      });
      this.checklist.set(steps.every(s => s.state === 'done') ? null : steps);
      this.loading.set(false);
      this.loadCandidatures(projects);
      this.loadRecommandes();
    });
    this.selection.trades().subscribe({ next: t => this.trades.set(t), error: () => undefined });
    this.profiles.search({ sort: 'rating', size: 6 }).subscribe({ next: p => this.talents.set(p.content), error: () => undefined });
  }

  private loadRecommandes(): void {
    const mission = this.ouvertes()[0];
    if (!mission?.id) return;
    this.match.getRecommendedFreelancers(mission.id, 6).subscribe({
      next: r => this.recommandes.set(r),
      error: () => this.recommandes.set([])
    });
  }

  /** 4,9 in French, in the interface language. */
  note(n: number): string {
    return new Intl.NumberFormat(this.theme.locale(), { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(n);
  }

  private loadCandidatures(projects: Project[]): void {
    const open = projects.filter(p => p.status === ProjectStatus.OPEN && p.id != null).slice(0, OPEN_READ);
    if (!open.length) return;
    forkJoin(Object.fromEntries(open.map(p => [String(p.id), this.applicationService.getByProject(p.id!).pipe(
      catchError(() => of([] as Application[])))])))
      .subscribe(byProject => this.candidatures.set(byProject as Record<number, Application[]>));
  }

  /** Applications of a mission, null when not read (not open, or beyond the latest five). */
  nbCandidatures(p: Project): number | null {
    return p.id != null && this.candidatures()[p.id] ? this.candidatures()[p.id].length : null;
  }

  /** The freelancer a mission is done with (« Avec Salma Ben Ali »), from its contract. */
  avecQui(p: Project): string | null {
    const c = this.contracts().find(x => x.projectId === p.id && (x.status === ContractStatus.ACTIVE || x.status === ContractStatus.COMPLETED));
    return c?.freelancerName ?? null;
  }

  tradeOf(code: string | null | undefined): Trade | undefined {
    return code ? this.trades().find(t => t.code === code) : undefined;
  }

  avancement(c: Contract): number {
    return avancement(c, this.now());
  }

  /** « 20 déc. » */
  dateCourte(d: Date): string {
    return new Intl.DateTimeFormat(this.theme.locale(), { day: 'numeric', month: 'short' }).format(d);
  }

  readonly getStatusTone = statusTone;
}
