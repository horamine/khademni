import { Component, inject, OnInit, signal } from '@angular/core';
import { BRAND } from '../../../shared/utils/brand-colors';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ThemeService } from '../../../core/services/theme.service';
import { BaseChartDirective } from 'ng2-charts';
import { ChartConfiguration, ChartData } from 'chart.js';
import { countByMonth, withDirection } from '../../../core/utils/chart-utils';
import { UserService } from '../../../core/services/user.service';
import { ProjectService } from '../../../core/services/project.service';
import { ContractService } from '../../../core/services/contract.service';
import { User, Role } from '../../../core/models/user.model';
import { Project, ProjectStatus } from '../../../core/models/project.model';
import { Contract, ContractStatus } from '../../../core/models/application.model';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, MatCardModule, MatIconModule, MatButtonModule, MatProgressSpinnerModule, TranslateModule, BaseChartDirective],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss'
})
export class AdminDashboardComponent implements OnInit {
  private readonly userService = inject(UserService);
  private readonly projectService = inject(ProjectService);
  private readonly contractService = inject(ContractService);
  private readonly translate = inject(TranslateService);
  private readonly theme = inject(ThemeService);

  readonly loading = signal(true);
  readonly users = signal<User[]>([]);
  readonly projects = signal<Project[]>([]);
  readonly contracts = signal<Contract[]>([]);

  get totalUsers(): number { return this.users().length; }
  get totalFreelancers(): number { return this.users().filter(u => u.role === Role.FREELANCER).length; }
  get totalClients(): number { return this.users().filter(u => u.role === Role.CLIENT).length; }
  get totalProjects(): number { return this.projects().length; }
  get openProjects(): number { return this.projects().filter(p => p.status === ProjectStatus.OPEN).length; }
  get totalContracts(): number { return this.contracts().length; }
  get activeContracts(): number { return this.contracts().filter(c => c.status === ContractStatus.ACTIVE).length; }
  get completedContracts(): number { return this.contracts().filter(c => c.status === ContractStatus.COMPLETED).length; }

  // Bar chart — users by role
  usersBarData: ChartData<'bar'> = { labels: [], datasets: [] };
  usersBarOptions: ChartConfiguration<'bar'>['options'] = {
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } }
  };

  // Line chart — new users and projects per month (last 6 months, real data)
  growthLineData: ChartConfiguration<'line'>['data'] = { labels: [], datasets: [] };
  growthLineOptions: ChartConfiguration<'line'>['options'] = {
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { position: 'bottom', labels: { boxWidth: 12 } } },
    scales: { y: { beginAtZero: true } }
  };

  // Donut — projects by status
  projectsDonutData: ChartData<'doughnut'> = { labels: [], datasets: [] };
  projectsDonutOptions: ChartConfiguration<'doughnut'>['options'] = {
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { position: 'bottom' } },
    cutout: '65%'
  };

  // Donut — contracts by status
  contractsDonutData: ChartData<'doughnut'> = { labels: [], datasets: [] };
  contractsDonutOptions: ChartConfiguration<'doughnut'>['options'] = {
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
    let loaded = 0;
    const done = () => { if (++loaded === 3) this.loading.set(false); };

    this.userService.getAllUsers().subscribe({
      next: (users) => {
        this.users.set(users);
        this.buildCharts();
        done();
      },
      error: done
    });

    this.projectService.getAll().subscribe({
      next: (projects) => {
        this.projects.set(projects);
        this.buildCharts();
        done();
      },
      error: done
    });

    this.contractService.getAll().subscribe({
      next: (contracts) => {
        this.contracts.set(contracts);
        this.buildCharts();
        done();
      },
      error: done
    });
  }

  private buildCharts(): void {
    const rtl = this.theme.dir() === 'rtl';
    this.usersBarOptions = withDirection(this.usersBarOptions, rtl);
    this.growthLineOptions = withDirection(this.growthLineOptions, rtl);
    this.projectsDonutOptions = withDirection(this.projectsDonutOptions, rtl);
    this.contractsDonutOptions = withDirection(this.contractsDonutOptions, rtl);
    const t = (key: string) => this.translate.instant(key);
    const locale = this.theme.locale();
    const users = this.users();
    const projects = this.projects();
    const contracts = this.contracts();
    const countRole = (role: Role) => users.filter(u => u.role === role).length;
    const countProjects = (...statuses: ProjectStatus[]) => projects.filter(p => statuses.includes(p.status as ProjectStatus)).length;
    const countContracts = (status: ContractStatus) => contracts.filter(c => c.status === status).length;

    this.usersBarData = {
      labels: [t('ROLES.FREELANCER'), t('ROLES.CLIENT'), t('ROLES.ADMIN')],
      datasets: [{
        data: [countRole(Role.FREELANCER), countRole(Role.CLIENT), countRole(Role.ADMIN)],
        backgroundColor: [BRAND.cobalt, BRAND.encre, BRAND.safran],
        borderWidth: 0
      }]
    };

    const usersPerMonth = countByMonth(users.map(u => u.createdAt), 6, locale);
    const projectsPerMonth = countByMonth(projects.map(p => p.createdAt), 6, locale);
    this.growthLineData = {
      labels: usersPerMonth.labels,
      datasets: [
        {
          data: usersPerMonth.data,
          label: t('DASHBOARD.CHART_USERS'),
          borderColor: BRAND.safran,
          backgroundColor: 'rgba(232,163,32,0.12)',
          fill: true,
          tension: 0.4,
        },
        {
          data: projectsPerMonth.data,
          label: t('DASHBOARD.CHART_PROJECTS'),
          borderColor: BRAND.cobalt,
          backgroundColor: 'rgba(35,64,168,0.1)',
          fill: true,
          tension: 0.4,
        }
      ]
    };

    this.projectsDonutData = {
      labels: [t('STATUS.OPEN'), t('STATUS.IN_PROGRESS'), t('STATUS.COMPLETED')],
      datasets: [{
        data: [
          countProjects(ProjectStatus.OPEN),
          countProjects(ProjectStatus.IN_PROGRESS),
          countProjects(ProjectStatus.CLOSED, ProjectStatus.COMPLETED)
        ],
        backgroundColor: [BRAND.cobalt, BRAND.encre, BRAND.bordure],
        borderWidth: 0
      }]
    };

    this.contractsDonutData = {
      labels: [t('STATUS.ACTIVE'), t('STATUS.COMPLETED'), t('STATUS.CANCELLED')],
      datasets: [{
        data: [
          countContracts(ContractStatus.ACTIVE),
          countContracts(ContractStatus.COMPLETED),
          countContracts(ContractStatus.CANCELLED)
        ],
        backgroundColor: [BRAND.encre, BRAND.success, BRAND.error],
        borderWidth: 0
      }]
    };
  }
}
