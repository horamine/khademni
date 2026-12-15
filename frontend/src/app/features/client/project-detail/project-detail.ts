import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDividerModule } from '@angular/material/divider';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { WriteButtonComponent } from '../../../shared/components/write-button/write-button';
import { TranslateModule } from '@ngx-translate/core';
import { NotifyService } from '../../../core/services/notify.service';
import { ConfirmService } from '../../../shared/components/confirm-dialog/confirm-dialog';
import { ProjectService } from '../../../core/services/project.service';
import { ApplicationService } from '../../../core/services/application.service';
import { ContractService } from '../../../core/services/contract.service';
import { MatchService } from '../../../core/services/match.service';
import { Project, ProjectStatus } from '../../../core/models/project.model';
import { Application, ApplicationStatus } from '../../../core/models/application.model';
import { RecommendedFreelancer } from '../../../core/models/match.model';
import { CreateContractDialogComponent } from './create-contract-dialog';
import { MatchScoreBadgeComponent } from '../../../shared/components/match-score-badge/match-score-badge';
import { MatchReasonsComponent } from '../../../shared/components/match-reasons/match-reasons';
import { AmountPipe } from '../../../shared/pipes/amount.pipe';
import { LocalDatePipe } from '../../../shared/pipes/local-date.pipe';
import { statusTone } from '../../../shared/utils/brand-colors';
import { ProgressService } from '../../../core/services/progress.service';
import { SHORTLIST_SEEN_KEY } from '../../../core/onboarding/start-checklist';

export type ApplicationSort = 'score' | 'date';

/** Best compatibility first (unknown scores last), or newest first; ties stay newest first. */
export function sortApplications(apps: Application[], by: ApplicationSort): Application[] {
  const time = (a: Application) => (a.appliedAt ? Date.parse(a.appliedAt) : 0);
  return [...apps].sort((a, b) =>
    by === 'score' ? (b.matchScore ?? -1) - (a.matchScore ?? -1) || time(b) - time(a) : time(b) - time(a));
}

@Component({
  selector: 'app-client-project-detail',
  standalone: true,
  imports: [
    AmountPipe, LocalDatePipe, CommonModule, RouterLink,
    MatCardModule, MatButtonModule, MatIconModule, MatChipsModule,
    MatProgressSpinnerModule, MatDividerModule, MatDialogModule, TranslateModule, WriteButtonComponent,
    MatchScoreBadgeComponent, MatchReasonsComponent
  ],
  templateUrl: './project-detail.html',
  styleUrl: './project-detail.scss'
})
export class ClientProjectDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly projectService = inject(ProjectService);
  private readonly applicationService = inject(ApplicationService);
  private readonly contractService = inject(ContractService);
  private readonly matchService = inject(MatchService);
  private readonly notify = inject(NotifyService);
  private readonly confirm = inject(ConfirmService);
  private readonly progress = inject(ProgressService);
  private readonly dialog = inject(MatDialog);

  readonly loading = signal(true);
  readonly project = signal<Project | null>(null);
  readonly applications = signal<Application[]>([]);
  readonly processingId = signal<number | null>(null);
  readonly recommendedFreelancers = signal<RecommendedFreelancer[]>([]);
  /** Order of the applications received: best compatibility first, or newest first. */
  readonly sortBy = signal<ApplicationSort>('score');
  readonly sortedApplications = computed(() => sortApplications(this.applications(), this.sortBy()));

  readonly ApplicationStatus = ApplicationStatus;
  readonly ProjectStatus = ProjectStatus;

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.projectService.getById(id).subscribe({
      next: (project) => {
        this.project.set(project);
        this.loadApplications(id);
        this.loadRecommendedFreelancers(id);
      },
      error: () => {
        this.loading.set(false);
        this.router.navigate(['/client/projects']);
      }
    });
  }

  loadApplications(projectId: number): void {
    this.applicationService.getByProject(projectId).subscribe({
      next: (apps) => {
        this.applications.set(apps);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  private loadRecommendedFreelancers(projectId: number): void {
    this.matchService.getRecommendedFreelancers(projectId, 5).subscribe({
      next: (recs) => {
        this.recommendedFreelancers.set(recs);
        // The start checklist of the company: the shortlist has been seen
        if (recs.length > 0) this.progress.mark(SHORTLIST_SEEN_KEY);
      },
      error: () => {}
    });
  }

  acceptApplication(app: Application): void {
    this.confirm.ask({ message: 'PROJECT_DETAIL.ACCEPT_CONFIRM', confirm: 'APPLICATIONS.ACCEPT' })
      .subscribe(ok => { if (ok) this.doAccept(app); });
  }

  private doAccept(app: Application): void {
    this.processingId.set(app.id!);
    this.applicationService.accept(app.id!).subscribe({
      next: () => {
        this.applications.update(apps => apps.map(a => a.id === app.id ? { ...a, status: ApplicationStatus.ACCEPTED } : a));
        this.processingId.set(null);
        this.notify.next('NEXT.DONE.ACCEPTED', 'NEXT.STEP.CONTRACT');
        this.projectService.updateStatus(this.project()!.id!, ProjectStatus.IN_PROGRESS).subscribe({
          next: (updated) => this.project.set(updated)
        });
      },
      error: () => {
        this.processingId.set(null);
      }
    });
  }

  rejectApplication(app: Application): void {
    this.confirm.ask({ message: 'PROJECT_DETAIL.REJECT_CONFIRM', confirm: 'APPLICATIONS.REJECT', danger: true })
      .subscribe(ok => { if (ok) this.doReject(app); });
  }

  private doReject(app: Application): void {
    this.processingId.set(app.id!);
    this.applicationService.reject(app.id!).subscribe({
      next: () => {
        this.applications.update(apps => apps.map(a => a.id === app.id ? { ...a, status: ApplicationStatus.REJECTED } : a));
        this.processingId.set(null);
        this.notify.info('TOAST.APPLICATION_REJECTED');
      },
      error: () => {
        this.processingId.set(null);
      }
    });
  }

  openCreateContractDialog(app: Application): void {
    const ref = this.dialog.open(CreateContractDialogComponent, {
      width: '480px',
      data: { application: app, project: this.project() }
    });
    ref.afterClosed().subscribe((result) => {
      if (result) {
        this.contractService.create({
          applicationId: app.id!,
          startDate: result.startDate,
          endDate: result.endDate,
          payment: result.payment
        }).subscribe({
          next: () => this.notify.next('NEXT.DONE.CONTRACT', 'NEXT.STEP.SIGNATURE'),
          error: () => {} // message shown by errorInterceptor
        });
      }
    });
  }

  deleteProject(): void {
    this.confirm.ask({ message: 'PROJECTS.DELETE_CONFIRM', params: { title: this.project()?.title }, confirm: 'COMMON.DELETE', danger: true })
      .subscribe(ok => { if (ok) this.doDelete(); });
  }

  private doDelete(): void {
    this.projectService.delete(this.project()!.id!).subscribe({
      next: () => {
        this.notify.success('TOAST.PROJECT_DELETED');
        this.router.navigate(['/client/projects']);
      },
      error: () => {} // message shown by errorInterceptor
    });
  }

  readonly getStatusTone = statusTone;

  pendingApplications(): Application[] {
    return this.applications().filter(a => a.status === ApplicationStatus.PENDING);
  }
}

