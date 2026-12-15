import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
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

const FILLED: (ProjectStatus | undefined)[] = [ProjectStatus.IN_PROGRESS, ProjectStatus.COMPLETED, ProjectStatus.CLOSED];
const STARTED: (ContractStatus | undefined)[] = [ContractStatus.ACTIVE, ContractStatus.COMPLETED];

/**
 * Company dashboard: quick actions at the very top, the start checklist, then the projects
 * over time (filtered by period and status) and the key percentages as rings.
 */
@Component({
  selector: 'app-client-dashboard',
  standalone: true,
  imports: [
    AmountPipe, LocalDatePipe, RouterLink, MatCardModule, MatIconModule, MatButtonModule, MatProgressSpinnerModule,
    TranslateModule, StartChecklistComponent, QuickActionsComponent, ActivityChartComponent, StatRingComponent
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

  readonly loading = signal(true);
  readonly projects = signal<Project[]>([]);
  readonly invitations = signal<Invitation[]>([]);
  readonly contracts = signal<Contract[]>([]);
  readonly recentProjects = computed(() => this.projects().slice(0, 5));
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
    });
  }

  readonly getStatusTone = statusTone;
}
