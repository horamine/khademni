import { Component, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ProjectService } from '../../../core/services/project.service';
import { ThemeService } from '../../../core/services/theme.service';
import { Project, ProjectStatus } from '../../../core/models/project.model';
import { CommonModule } from '@angular/common';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { BaseChartDirective } from 'ng2-charts';
import { ChartConfiguration, ChartData } from 'chart.js';
import { countByMonth, withDirection } from '../../../core/utils/chart-utils';
import { AmountPipe } from '../../../shared/pipes/amount.pipe';
import { LocalDatePipe } from '../../../shared/pipes/local-date.pipe';
import { BRAND, statusTone } from '../../../shared/utils/brand-colors';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { AuthService } from '../../../core/services/auth.service';
import { InvitationService } from '../../../core/services/invitation.service';
import { ContractService } from '../../../core/services/contract.service';
import { ProgressService } from '../../../core/services/progress.service';
import { ContractStatus } from '../../../core/models/application.model';
import { ChecklistStep, clientChecklist, SHORTLIST_SEEN_KEY } from '../../../core/onboarding/start-checklist';
import { StartChecklistComponent } from '../../../shared/components/start-checklist/start-checklist';

@Component({
  selector: 'app-client-dashboard',
  standalone: true,
  imports: [AmountPipe, LocalDatePipe, CommonModule, RouterLink, MatCardModule, MatIconModule, MatButtonModule, MatProgressSpinnerModule, TranslateModule, BaseChartDirective, StartChecklistComponent],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss'
})
export class ClientDashboardComponent implements OnInit {
  private readonly projectService = inject(ProjectService);
  private readonly translate = inject(TranslateService);
  private readonly theme = inject(ThemeService);
  private readonly auth = inject(AuthService);
  private readonly invitations = inject(InvitationService);
  private readonly contracts = inject(ContractService);
  private readonly progress = inject(ProgressService);

  /** null until the facts are loaded; hidden once every step is done. */
  readonly checklist = signal<ChecklistStep[] | null>(null);

  readonly loading = signal(true);
  readonly projects = signal<Project[]>([]);
  readonly recentProjects = signal<Project[]>([]);

  get totalProjects(): number { return this.projects().length; }
  get openProjects(): number { return this.projects().filter(p => p.status === ProjectStatus.OPEN).length; }
  get inProgressProjects(): number { return this.projects().filter(p => p.status === ProjectStatus.IN_PROGRESS).length; }
  get closedProjects(): number { return this.projects().filter(p => p.status === ProjectStatus.CLOSED || p.status === ProjectStatus.COMPLETED).length; }

  // Line chart — projects created per month (last 6 months, real data)
  lineChartData: ChartConfiguration<'line'>['data'] = { labels: [], datasets: [] };
  lineChartOptions: ChartConfiguration<'line'>['options'] = {
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } }
  };

  // Donut chart — projects by status
  donutChartData: ChartData<'doughnut'> = { labels: [], datasets: [] };
  donutChartOptions: ChartConfiguration<'doughnut'>['options'] = {
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { position: 'bottom' } },
    cutout: '65%'
  };

  constructor() {
    this.buildCharts();
    // Labels and month names follow a language switch.
    this.translate.onLangChange.pipe(takeUntilDestroyed()).subscribe(() => this.buildCharts());
  }

  ngOnInit(): void {
    this.projectService.getMyProjects().subscribe({
      next: (projects) => {
        this.projects.set(projects);
        this.recentProjects.set(projects.slice(0, 5));
        this.buildCharts();
        this.loading.set(false);
        this.loadChecklist(projects);
      },
      error: () => this.loading.set(false)
    });
  }

  private loadChecklist(projects: Project[]): void {
    const clientId = this.auth.userId();
    if (!clientId) return;
    forkJoin({
      seen: this.progress.load(),
      invitations: this.invitations.sentByMe().pipe(catchError(() => of([]))),
      contracts: this.contracts.getByClient(clientId).pipe(catchError(() => of([])))
    }).subscribe(({ seen, invitations, contracts }) => {
      const steps = clientChecklist({
        hasProject: projects.length > 0,
        firstProjectId: projects[0]?.id ?? null,
        shortlistSeen: seen.has(SHORTLIST_SEEN_KEY),
        hasInvitation: invitations.length > 0,
        hasContract: contracts.some(c => c.status !== ContractStatus.CANCELLED && c.status !== ContractStatus.REJECTED)
      });
      this.checklist.set(steps.every(s => s.state === 'done') ? null : steps);
    });
  }

  private buildCharts(): void {
    const rtl = this.theme.dir() === 'rtl';
    this.lineChartOptions = withDirection(this.lineChartOptions, rtl);
    this.donutChartOptions = withDirection(this.donutChartOptions, rtl);
    const t = (key: string) => this.translate.instant(key);
    const perMonth = countByMonth(this.projects().map(p => p.createdAt), 6, this.theme.locale());
    this.lineChartData = {
      labels: perMonth.labels,
      datasets: [{
        data: perMonth.data,
        label: t('DASHBOARD.CHART_PROJECTS'),
        borderColor: BRAND.cobalt,
        backgroundColor: 'rgba(35,64,168,0.1)',
        fill: true,
        tension: 0.4,
        pointBackgroundColor: BRAND.cobalt,
      }]
    };
    this.donutChartData = {
      labels: [t('STATUS.OPEN'), t('STATUS.IN_PROGRESS'), t('STATUS.COMPLETED')],
      datasets: [{
        data: [this.openProjects, this.inProgressProjects, this.closedProjects],
        backgroundColor: [BRAND.cobalt, BRAND.encre, BRAND.bordure],
        borderWidth: 0
      }]
    };
  }

  readonly getStatusTone = statusTone;
}
