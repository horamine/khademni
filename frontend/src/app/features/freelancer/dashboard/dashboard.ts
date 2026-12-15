import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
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

/** Contracts that really started: the others (refused, cancelled) do not count as missions. */
const STARTED: (ContractStatus | undefined)[] = [ContractStatus.ACTIVE, ContractStatus.COMPLETED];

/**
 * Freelancer dashboard: quick actions at the very top, the start checklist, then the
 * applications over time (filtered by period and status) and the key percentages as rings.
 */
@Component({
  selector: 'app-freelancer-dashboard',
  standalone: true,
  imports: [
    AmountPipe, LocalDatePipe, RouterLink, MatCardModule, MatIconModule, MatButtonModule, MatProgressSpinnerModule,
    TranslateModule, MatchScoreBadgeComponent, MatchReasonsComponent, StartChecklistComponent, QuickActionsComponent,
    ActivityChartComponent, StatRingComponent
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
  private readonly contractService = inject(ContractService);
  private readonly messaging = inject(MessagingService);

  readonly loading = signal(true);
  readonly applications = signal<Application[]>([]);
  readonly contracts = signal<Contract[]>([]);
  readonly portfolioPercent = signal<number | null>(null);
  readonly recommendations = signal<RecommendedProject[]>([]);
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
  }

  private loadRecommendations(userId: number): void {
    this.loadingRecommendations.set(true);
    this.matchService.getRecommendedProjects(userId, 5).subscribe({
      next: (recs) => {
        this.recommendations.set(recs);
        this.loadingRecommendations.set(false);
      },
      error: () => this.loadingRecommendations.set(false)
    });
  }

  readonly getStatusTone = statusTone;
}
