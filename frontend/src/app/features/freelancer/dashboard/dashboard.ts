import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { TranslateModule } from '@ngx-translate/core';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { ApplicationService } from '../../../core/services/application.service';
import { AuthService } from '../../../core/services/auth.service';
import { MatchService } from '../../../core/services/match.service';
import { ProfileService } from '../../../core/services/profile.service';
import { SelectionService } from '../../../core/services/selection.service';
import { ContractService } from '../../../core/services/contract.service';
import { MessagingService } from '../../../core/services/messaging.service';
import { ProjectService } from '../../../core/services/project.service';
import { UserService } from '../../../core/services/user.service';
import { Project } from '../../../core/models/project.model';
import { Trade } from '../../../core/models/selection.model';
import { LocalizedPipe } from '../../../shared/pipes/localized.pipe';
import { CarrouselComponent } from '../../../shared/identite/carrousel';
import { Application, ApplicationStatus, Contract, ContractStatus } from '../../../core/models/application.model';
import { RecommendedProject } from '../../../core/models/match.model';
import { ChecklistStep, freelancerChecklist } from '../../../core/onboarding/start-checklist';
import { percent } from '../../../core/utils/histogram';
import { MatchScoreBadgeComponent } from '../../../shared/components/match-score-badge/match-score-badge';
import { MatchReasonsComponent } from '../../../shared/components/match-reasons/match-reasons';
import { StartChecklistComponent } from '../../../shared/components/start-checklist/start-checklist';
import { QuickAction, QuickActionsComponent } from '../../../shared/components/quick-actions/quick-actions';
import { ActivityChartComponent, StatusFilter } from '../../../shared/components/activity-chart/activity-chart';
import { StatRingComponent } from '../../../shared/components/stat-ring/stat-ring';
import { AmountPipe } from '../../../shared/pipes/amount.pipe';
import { LocalDatePipe } from '../../../shared/pipes/local-date.pipe';
import { statusTone } from '../../../shared/utils/brand-colors';
import { RatingService } from '../../../core/services/rating.service';
import { ThemeService } from '../../../core/services/theme.service';
import { Conversation } from '../../../core/models/messaging.model';
import { Membership, ProfileCompletion } from '../../../core/models/profile.model';
import { FreelancerRatingSummary } from '../../../core/models/rating.model';
import { BlocComponent } from '../../../shared/identite/bloc';
import { RouteComponent } from '../../../shared/identite/route';
import { NoteComponent } from '../../../shared/identite/note';
import { CarteEtat, CarteMembreComponent, IconeComponent } from '../../../shared/gravure';
import { otherName } from '../../accueil/messages-dock';
import {
  EtiquetteMission, avancement, echeances, etiquetteMission, initiales, livraisonsSemaine, missionsAffichees, montantProtege,
  prenom, revenusDuMois
} from '../../../shared/identite/espace';

/** A card of « Missions pour toi »: the recommendation, its company, its tag and its métier. */
export interface MissionPourToi {
  rec: RecommendedProject;
  entreprise: string | null;
  etiquette: EtiquetteMission | null;
  metier: Trade | null;
}

/** Contracts that really started: the others (refused, cancelled) do not count as missions. */
const STARTED: (ContractStatus | undefined)[] = [ContractStatus.ACTIVE, ContractStatus.COMPLETED];

/**
 * « Ta route », the freelancer space (docs/design/khademni-identite-freelance.html): the four key figures,
 * the missions with their route to the island, the deadlines, the card, the profile and the latest messages.
 * Everything comes from the API (contracts, applications, ratings, conversations, profile). It keeps what
 * the dashboard had: quick actions, start checklist, applications over time, rings and recommendations.
 */
@Component({
  selector: 'app-freelancer-dashboard',
  standalone: true,
  imports: [
    AmountPipe, LocalDatePipe, RouterLink, MatButtonModule, MatProgressSpinnerModule,
    TranslateModule, MatchScoreBadgeComponent, MatchReasonsComponent, StartChecklistComponent, QuickActionsComponent,
    ActivityChartComponent, StatRingComponent, BlocComponent, RouteComponent, NoteComponent, CarteMembreComponent,
    IconeComponent, CarrouselComponent, LocalizedPipe
  ],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss'
})
export class FreelancerDashboardComponent implements OnInit {
  private readonly applicationService = inject(ApplicationService);
  private readonly authService = inject(AuthService);
  private readonly matchService = inject(MatchService);
  private readonly profiles = inject(ProfileService);
  private readonly selection = inject(SelectionService);
  private readonly projects = inject(ProjectService);
  private readonly users = inject(UserService);
  private readonly contractService = inject(ContractService);
  private readonly messaging = inject(MessagingService);
  private readonly ratings = inject(RatingService);
  protected readonly theme = inject(ThemeService);
  readonly Statut = ContractStatus;
  protected readonly auth = this.authService;

  readonly loading = signal(true);
  readonly applications = signal<Application[]>([]);
  readonly contracts = signal<Contract[]>([]);
  readonly portfolioPercent = signal<number | null>(null);
  readonly completion = signal<ProfileCompletion | null>(null);
  readonly membership = signal<Membership | null>(null);
  readonly note = signal<FreelancerRatingSummary | null>(null);
  readonly conversations = signal<Conversation[]>([]);
  /** « now » of the page: the tests set it. */
  readonly now = signal(new Date());

  readonly prenom = computed(() => prenom(this.authService.currentUser()?.name));
  readonly enCours = computed(() => this.contracts().filter(c => c.status === ContractStatus.ACTIVE));
  readonly missions = computed(() => missionsAffichees(this.contracts()));
  readonly echeances = computed(() => echeances(this.contracts(), this.now()));
  readonly livraisonsSemaine = computed(() => livraisonsSemaine(this.contracts(), this.now()));
  readonly revenus = computed(() => revenusDuMois(this.contracts(), this.now()));
  readonly protege = computed(() => montantProtege(this.contracts()));
  readonly enAttente = computed(() => this.applications().filter(a => a.status === ApplicationStatus.PENDING).length);
  /** « prochaine escale : le 20 décembre », from the real next deadline; none without one. */
  readonly escale = computed(() => {
    const next = this.echeances()[0];
    return next ? this.dateLongue(next.date) : null;
  });
  readonly carteEtat = computed<CarteEtat>(() => (this.membership() ? 'membre' : 'candidat'));
  readonly messagesRecents = computed(() => [...this.conversations()]
    .filter(c => c.lastMessageAt)
    .sort((a, b) => (b.lastMessageAt ?? '').localeCompare(a.lastMessageAt ?? ''))
    .slice(0, 3));
  readonly sousTitre = computed(() => {
    const n = this.enCours().length;
    return n === 0 ? 'KH.ESPACE.FREELANCE_SOUS_0' : n === 1 ? 'KH.ESPACE.FREELANCE_SOUS_1' : 'KH.ESPACE.FREELANCE_SOUS_N';
  });
  readonly recommendations = signal<RecommendedProject[]>([]);
  /** The open missions, for the company and the date of each recommendation. */
  readonly projetsOuverts = signal<Project[]>([]);
  readonly entreprises = signal<Record<number, string>>({});
  readonly metiers = signal<Trade[]>([]);
  readonly missionsPourToi = computed<MissionPourToi[]>(() => {
    const projets = new Map(this.projetsOuverts().map(p => [p.id, p]));
    const connus = new Set(this.contracts().filter(c => STARTED.includes(c.status)).map(c => c.clientId));
    return this.recommendations().map(rec => {
      const projet = projets.get(rec.projectId);
      return {
        rec,
        entreprise: projet?.clientId ? this.entreprises()[projet.clientId] ?? null : null,
        etiquette: etiquetteMission(rec, projet, connus, this.now()),
        metier: rec.tradeCode ? this.metiers().find(t => t.code === rec.tradeCode) ?? null : null
      };
    });
  });
  readonly loadingRecommendations = signal(false);
  /** null until the facts are loaded; hidden once every step is done. */
  readonly checklist = signal<ChecklistStep[] | null>(null);

  readonly actions = computed<QuickAction[]>(() => [
    { labelKey: 'DASHBOARD.ACTIONS.PORTFOLIO', icon: 'collections', route: '/freelancer/portfolio', tone: 'encre' },
    { labelKey: 'DASHBOARD.ACTIONS.DOSSIER', icon: 'assignment', route: '/freelancer/selection' },
    { labelKey: 'DASHBOARD.ACTIONS.BROWSE', icon: 'travel_explore', route: '/freelancer/projects' },
    { labelKey: 'DASHBOARD.ACTIONS.MESSAGES', icon: 'forum', route: '/messages', badge: this.messaging.unreadTotal() }
  ]);

  readonly chartItems = computed(() => this.applications().map(a => ({ date: a.appliedAt, status: a.status })));
  readonly statusFilters: StatusFilter[] = [
    { labelKey: 'APPLICATION_STATUS.PENDING', statuses: [ApplicationStatus.PENDING] },
    { labelKey: 'APPLICATION_STATUS.ACCEPTED', statuses: [ApplicationStatus.ACCEPTED] },
    { labelKey: 'APPLICATION_STATUS.REJECTED', statuses: [ApplicationStatus.REJECTED] }
  ];

  /** Accepted among the applications sent. */
  readonly acceptanceRate = computed(() => percent(
    this.applications().filter(a => a.status === ApplicationStatus.ACCEPTED).length, this.applications().length));
  readonly startedMissions = computed(() => this.contracts().filter(c => STARTED.includes(c.status)));
  /** Completed among the missions that started. */
  readonly completedRate = computed(() => percent(
    this.startedMissions().filter(c => c.status === ContractStatus.COMPLETED).length, this.startedMissions().length));

  ngOnInit(): void {
    const userId = this.authService.userId();
    if (!userId) {
      this.loading.set(false);
      return;
    }
    forkJoin({
      applications: this.applicationService.getByFreelancer(userId).pipe(catchError(() => of([] as Application[]))),
      completion: this.profiles.completion(userId).pipe(catchError(() => of(null))),
      dossiers: this.selection.myDossiers().pipe(catchError(() => of([]))),
      membership: this.selection.loadMyMembership(userId),
      contracts: this.contractService.getByFreelancer(userId).pipe(catchError(() => of([] as Contract[])))
    }).subscribe(({ applications, completion, dossiers, membership, contracts }) => {
      this.applications.set(applications);
      this.contracts.set(contracts);
      this.portfolioPercent.set(completion?.percent ?? null);
      this.completion.set(completion);
      this.membership.set(membership ?? null);
      const steps = freelancerChecklist({
        portfolioPercent: completion?.percent ?? 0,
        dossierSubmitted: dossiers.some(d => d.status !== 'BROUILLON'),
        member: !!membership,
        firstMission: contracts.some(c => STARTED.includes(c.status))
      });
      this.checklist.set(steps.every(s => s.state === 'done') ? null : steps);
      this.loading.set(false);
    });
    this.loadRecommendations(userId);
    this.ratings.getAverage(userId).subscribe({ next: n => this.note.set(n), error: () => undefined });
    this.messaging.list().subscribe({ next: c => this.conversations.set(c), error: () => undefined });
  }

  avancement(c: Contract): number {
    return avancement(c, this.now());
  }

  /** Where the mission is: delivery date while in progress, waiting for the answer, or paid. */
  statutCle(c: Contract): string {
    if (c.status === ContractStatus.COMPLETED) return 'KH.ESPACE.STATUT_PAYEE';
    if (c.status === ContractStatus.PENDING) return 'KH.ESPACE.STATUT_ATTENTE';
    return 'KH.ESPACE.STATUT_LIVRAISON';
  }

  interlocuteur(c: Conversation): string | null {
    return otherName(c, this.authService.userId());
  }

  readonly initiales = initiales;

  jour(d: Date): string {
    return new Intl.DateTimeFormat(this.theme.locale(), { day: 'numeric' }).format(d);
  }

  mois(d: Date): string {
    return new Intl.DateTimeFormat(this.theme.locale(), { month: 'short' }).format(d);
  }

  /** « 4,9 » / « 4٫9 »; a dash before the first review. */
  readonly noteMoyenne = computed(() => {
    const n = this.note();
    if (!n?.totalRatings) return '—';
    return new Intl.NumberFormat(this.theme.locale(), { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(n.averageScore);
  });

  /** « décembre » / « ديسمبر »: the month of the earnings. */
  readonly nomDuMois = computed(() => new Intl.DateTimeFormat(this.theme.locale(), { month: 'long' }).format(this.now()));

  dateLongue(d: Date): string {
    return new Intl.DateTimeFormat(this.theme.locale(), { day: 'numeric', month: 'long' }).format(d);
  }

  private loadRecommendations(userId: number): void {
    this.loadingRecommendations.set(true);
    this.matchService.getRecommendedProjects(userId, 5).subscribe({
      next: (recs) => {
        this.recommendations.set(recs);
        this.loadingRecommendations.set(false);
        if (recs.length > 0) this.loadMissionDetails();
      },
      error: () => this.loadingRecommendations.set(false)
    });
  }

  /** Company and publication date of the recommended missions, and the names of the métiers. */
  private loadMissionDetails(): void {
    this.selection.trades().subscribe({ next: t => this.metiers.set(t), error: () => undefined });
    this.projects.getOpen().subscribe({
      next: list => {
        this.projetsOuverts.set(list);
        const wanted = new Set(this.recommendations().map(r => r.projectId));
        const ids = [...new Set(list.filter(p => p.id && wanted.has(p.id)).map(p => p.clientId)
          .filter((id): id is number => !!id))];
        if (ids.length === 0) return;
        this.users.companies(ids).subscribe({ next: c => this.entreprises.set(c), error: () => undefined });
      },
      error: () => undefined
    });
  }

  initialesDe(name: string | null): string {
    return initiales(name ?? 'Khademni');
  }

  readonly getStatusTone = statusTone;
}
