import { Component, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatChipsModule } from '@angular/material/chips';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ThemeService } from '../../../core/services/theme.service';
import { BaseChartDirective } from 'ng2-charts';
import { ChartConfiguration, ChartData } from 'chart.js';
import { countByMonth, withDirection } from '../../../core/utils/chart-utils';
import { ApplicationService } from '../../../core/services/application.service';
import { AuthService } from '../../../core/services/auth.service';
import { MatchService } from '../../../core/services/match.service';
import { Application, ApplicationStatus } from '../../../core/models/application.model';
import { RecommendedProject } from '../../../core/models/match.model';
import { MatchScoreBadgeComponent } from '../../../shared/components/match-score-badge/match-score-badge';
import { MatchReasonsComponent } from '../../../shared/components/match-reasons/match-reasons';
import { AmountPipe } from '../../../shared/pipes/amount.pipe';
import { LocalDatePipe } from '../../../shared/pipes/local-date.pipe';
import { BRAND, statusTone } from '../../../shared/utils/brand-colors';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { ProfileService } from '../../../core/services/profile.service';
import { SelectionService } from '../../../core/services/selection.service';
import { ContractService } from '../../../core/services/contract.service';
import { ChecklistStep, freelancerChecklist } from '../../../core/onboarding/start-checklist';
import { StartChecklistComponent } from '../../../shared/components/start-checklist/start-checklist';
import { ContractStatus } from '../../../core/models/application.model';

@Component({
  selector: 'app-freelancer-dashboard',
  standalone: true,
  imports: [AmountPipe, LocalDatePipe, CommonModule, RouterLink, MatCardModule, MatIconModule, MatButtonModule, MatProgressSpinnerModule, MatChipsModule, TranslateModule, BaseChartDirective, MatchScoreBadgeComponent, MatchReasonsComponent, StartChecklistComponent],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss'
})
export class FreelancerDashboardComponent implements OnInit {
  private readonly applicationService = inject(ApplicationService);
  private readonly authService = inject(AuthService);
  private readonly matchService = inject(MatchService);
  private readonly translate = inject(TranslateService);
  private readonly theme = inject(ThemeService);
  private readonly profiles = inject(ProfileService);
  private readonly selection = inject(SelectionService);
  private readonly contracts = inject(ContractService);

  /** null until the facts are loaded; hidden once every step is done. */
  readonly checklist = signal<ChecklistStep[] | null>(null);

  readonly loading = signal(true);
  readonly applications = signal<Application[]>([]);
  readonly recommendations = signal<RecommendedProject[]>([]);
  readonly loadingRecommendations = signal(false);

  get totalApplications(): number { return this.applications().length; }
  get acceptedApplications(): number { return this.applications().filter(a => a.status === ApplicationStatus.ACCEPTED).length; }
  get pendingApplications(): number { return this.applications().filter(a => a.status === ApplicationStatus.PENDING).length; }
  get rejectedApplications(): number { return this.applications().filter(a => a.status === ApplicationStatus.REJECTED).length; }

  // Line chart — applications sent per month (last 6 months, real data)
  lineChartData: ChartConfiguration<'line'>['data'] = { labels: [], datasets: [] };
  lineChartOptions: ChartConfiguration<'line'>['options'] = {
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } }
  };

  // Bar chart — applications by status (real data)
  barChartData: ChartData<'bar'> = { labels: [], datasets: [] };
  barChartOptions: ChartConfiguration<'bar'>['options'] = {
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } }
  };

  constructor() {
    this.buildCharts();
    // Labels and month names follow a language switch.
    this.translate.onLangChange.pipe(takeUntilDestroyed()).subscribe(() => this.buildCharts());
  }

  ngOnInit(): void {
    const userId = this.authService.userId();
    if (userId) {
      this.applicationService.getByFreelancer(userId).subscribe({
        next: (apps) => {
          this.applications.set(apps);
          this.buildCharts();
          this.loading.set(false);
        },
        error: () => this.loading.set(false)
      });
      this.loadRecommendations(userId);
      this.loadChecklist(userId);
    } else {
      this.loading.set(false);
    }
  }

  private loadChecklist(userId: number): void {
    forkJoin({
      completion: this.profiles.completion(userId).pipe(catchError(() => of({ percent: 0, missing: [] }))),
      dossiers: this.selection.myDossiers().pipe(catchError(() => of([]))),
      membership: this.selection.loadMyMembership(userId),
      contracts: this.contracts.getByFreelancer(userId).pipe(catchError(() => of([])))
    }).subscribe(({ completion, dossiers, membership, contracts }) => {
      const steps = freelancerChecklist({
        portfolioPercent: completion.percent,
        dossierSubmitted: dossiers.some(d => d.status !== 'BROUILLON'),
        member: !!membership,
        firstMission: contracts.some(c => c.status === ContractStatus.ACTIVE || c.status === ContractStatus.COMPLETED)
      });
      this.checklist.set(steps.every(s => s.state === 'done') ? null : steps);
    });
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

  private buildCharts(): void {
    const rtl = this.theme.dir() === 'rtl';
    this.lineChartOptions = withDirection(this.lineChartOptions, rtl);
    this.barChartOptions = withDirection(this.barChartOptions, rtl);
    const t = (key: string) => this.translate.instant(key);
    const perMonth = countByMonth(this.applications().map(a => a.appliedAt), 6, this.theme.locale());
    this.lineChartData = {
      labels: perMonth.labels,
      datasets: [{
        data: perMonth.data,
        label: t('DASHBOARD.CHART_APPLICATIONS'),
        borderColor: BRAND.cobalt,
        backgroundColor: 'rgba(35,64,168,0.1)',
        fill: true,
        tension: 0.4,
        pointBackgroundColor: BRAND.cobalt,
      }]
    };
    this.barChartData = {
      labels: [t('APPLICATION_STATUS.ACCEPTED'), t('APPLICATION_STATUS.PENDING'), t('APPLICATION_STATUS.REJECTED')],
      datasets: [{
        data: [this.acceptedApplications, this.pendingApplications, this.rejectedApplications],
        label: t('DASHBOARD.CHART_APPLICATIONS'),
        backgroundColor: [BRAND.success, BRAND.safran, BRAND.error]
      }]
    };
  }

  readonly getStatusTone = statusTone;
}

