import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatChipsModule } from '@angular/material/chips';
import { TranslateModule } from '@ngx-translate/core';
import { BaseChartDirective } from 'ng2-charts';
import { ChartConfiguration, ChartData } from 'chart.js';
import { countByMonth } from '../../../core/utils/chart-utils';
import { ApplicationService } from '../../../core/services/application.service';
import { AuthService } from '../../../core/services/auth.service';
import { MatchService } from '../../../core/services/match.service';
import { Application, ApplicationStatus } from '../../../core/models/application.model';
import { RecommendedProject } from '../../../core/models/match.model';
import { MatchScoreBadgeComponent } from '../../../shared/components/match-score-badge/match-score-badge';
import { AmountPipe } from '../../../shared/pipes/amount.pipe';

@Component({
  selector: 'app-freelancer-dashboard',
  standalone: true,
  imports: [AmountPipe, CommonModule, RouterLink, MatCardModule, MatIconModule, MatButtonModule, MatProgressSpinnerModule, MatChipsModule, TranslateModule, BaseChartDirective, MatchScoreBadgeComponent],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss'
})
export class FreelancerDashboardComponent implements OnInit {
  private readonly applicationService = inject(ApplicationService);
  private readonly authService = inject(AuthService);
  private readonly matchService = inject(MatchService);

  readonly loading = signal(true);
  readonly applications = signal<Application[]>([]);
  readonly recommendations = signal<RecommendedProject[]>([]);
  readonly loadingRecommendations = signal(false);

  get totalApplications(): number { return this.applications().length; }
  get acceptedApplications(): number { return this.applications().filter(a => a.status === ApplicationStatus.ACCEPTED).length; }
  get pendingApplications(): number { return this.applications().filter(a => a.status === ApplicationStatus.PENDING).length; }
  get rejectedApplications(): number { return this.applications().filter(a => a.status === ApplicationStatus.REJECTED).length; }

  // Line chart — applications sent per month (last 6 months, real data)
  lineChartData: ChartConfiguration<'line'>['data'] = {
    labels: countByMonth([]).labels,
    datasets: [{
      data: countByMonth([]).data,
      label: 'Candidatures',
      borderColor: '#004E89',
      backgroundColor: 'rgba(0,78,137,0.1)',
      fill: true,
      tension: 0.4,
      pointBackgroundColor: '#004E89',
    }]
  };
  lineChartOptions: ChartConfiguration<'line'>['options'] = {
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } }
  };

  // Bar chart — applications by status (real data)
  barChartData: ChartData<'bar'> = {
    labels: ['Acceptées', 'En attente', 'Refusées'],
    datasets: [{ data: [0, 0, 0], label: 'Candidatures', backgroundColor: ['#00B894', '#FDCB6E', '#E74C3C'] }]
  };
  barChartOptions: ChartConfiguration<'bar'>['options'] = {
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } }
  };

  ngOnInit(): void {
    const userId = this.authService.userId();
    if (userId) {
      this.applicationService.getByFreelancer(userId).subscribe({
        next: (apps) => {
          this.applications.set(apps);
          this.updateCharts(apps);
          this.loading.set(false);
        },
        error: () => this.loading.set(false)
      });
      this.loadRecommendations(userId);
    } else {
      this.loading.set(false);
    }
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

  private updateCharts(apps: Application[]): void {
    const perMonth = countByMonth(apps.map(a => a.appliedAt));
    this.lineChartData = {
      labels: perMonth.labels,
      datasets: [{ ...this.lineChartData.datasets[0], data: perMonth.data }]
    };
    this.barChartData = {
      ...this.barChartData,
      datasets: [{
        ...this.barChartData.datasets[0],
        data: [this.acceptedApplications, this.pendingApplications, this.rejectedApplications]
      }]
    };
  }

  getStatusColor(status?: string): string {
    switch (status) {
      case 'PENDING': return '#FDCB6E';
      case 'ACCEPTED': return '#00B894';
      case 'REJECTED': return '#E74C3C';
      default: return '#636E72';
    }
  }
}

