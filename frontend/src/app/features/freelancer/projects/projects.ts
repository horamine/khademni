import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { TranslateModule } from '@ngx-translate/core';
import { NotifyService } from '../../../core/services/notify.service';
import { ProjectService } from '../../../core/services/project.service';
import { ApplicationService } from '../../../core/services/application.service';
import { AuthService } from '../../../core/services/auth.service';
import { MatchService } from '../../../core/services/match.service';
import { SelectionService } from '../../../core/services/selection.service';
import { Project } from '../../../core/models/project.model';
import { RecommendedProject } from '../../../core/models/match.model';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { MatchScoreBadgeComponent } from '../../../shared/components/match-score-badge/match-score-badge';
import { MatchReasonsComponent } from '../../../shared/components/match-reasons/match-reasons';
import { LocalizedPipe } from '../../../shared/pipes/localized.pipe';
import { AmountPipe } from '../../../shared/pipes/amount.pipe';
import { LocalDatePipe } from '../../../shared/pipes/local-date.pipe';

/** Projects of the métier first (in their order), then the others; without a métier, all are "others". */
export function splitByTrade(projects: Project[], tradeCode: string | null): { mine: Project[]; others: Project[] } {
  if (!tradeCode) return { mine: [], others: projects };
  return {
    mine: projects.filter(p => p.tradeCode === tradeCode),
    others: projects.filter(p => p.tradeCode !== tradeCode)
  };
}

@Component({
  selector: 'app-freelancer-projects',
  standalone: true,
  imports: [
    AmountPipe, LocalDatePipe, CommonModule, RouterLink, FormsModule, ReactiveFormsModule,
    MatCardModule, MatButtonModule, MatIconModule, MatChipsModule,
    MatProgressSpinnerModule, MatFormFieldModule, MatInputModule,
    MatchScoreBadgeComponent, MatchReasonsComponent, LocalizedPipe, TranslateModule
  ],
  templateUrl: './projects.html',
  styleUrl: './projects.scss'
})
export class FreelancerProjectsComponent implements OnInit {
  private readonly projectService = inject(ProjectService);
  private readonly applicationService = inject(ApplicationService);
  private readonly authService = inject(AuthService);
  private readonly matchService = inject(MatchService);
  private readonly notify = inject(NotifyService);
  private readonly fb = inject(FormBuilder);
  private readonly selection = inject(SelectionService);

  /** Only members admitted by the selection apply; the others are invited to join (undefined: still loading). */
  readonly member = computed(() => {
    const m = this.selection.myMembership();
    return m === undefined ? undefined : !!m;
  });

  readonly loading = signal(true);
  readonly projects = signal<Project[]>([]);
  readonly filtered = signal<Project[]>([]);
  readonly applyingTo = signal<number | null>(null);
  readonly appliedIds = signal<Set<number>>(new Set());
  readonly topRecommendedIds = signal<Map<number, RecommendedProject>>(new Map());
  /** Métier of the member (none for the others). */
  readonly myTrade = computed(() => this.selection.myMembership()?.trade ?? null);
  /** The projects of my métier first, then the others. */
  readonly groups = computed(() => splitByTrade(this.filtered(), this.myTrade()?.code ?? null));

  searchTerm = '';

  applyForm = this.fb.group({
    coverLetter: ['', [Validators.required, Validators.minLength(20)]],
    proposedBudget: [null as number | null, [Validators.required, Validators.min(1)]]
  });

  activeApplyProjectId = signal<number | null>(null);

  ngOnInit(): void {
    const userId = this.authService.userId();
    if (userId) this.selection.loadMyMembership(userId).subscribe();
    // Already applied (also through an accepted invitation): no second "Postuler".
    if (userId) {
      this.applicationService.getByFreelancer(userId).subscribe({
        next: (apps) => this.appliedIds.update(ids => new Set([...ids, ...apps.map(a => a.projectId)])),
        error: () => {}
      });
    }
    this.projectService.getOpen().subscribe({
      next: (projects) => {
        this.projects.set(projects);
        this.filtered.set(projects);
        this.loading.set(false);
        this.loadRecommendations();
      },
      error: () => this.loading.set(false)
    });
  }

  private loadRecommendations(): void {
    const userId = this.authService.userId();
    if (!userId) return;
    this.matchService.getRecommendedProjects(userId, 50).subscribe({
      next: (recs) => {
        const map = new Map<number, RecommendedProject>();
        recs.forEach(r => map.set(r.projectId, r));
        this.topRecommendedIds.set(map);
      },
      error: () => {}
    });
  }

  getRecommendation(projectId: number): RecommendedProject | undefined {
    return this.topRecommendedIds().get(projectId);
  }

  applyFilter(): void {
    const q = this.searchTerm.toLowerCase();
    if (!q.trim()) {
      this.filtered.set(this.projects());
      return;
    }
    this.filtered.set(this.projects().filter(p =>
      p.title.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q) ||
      p.requiredSkills?.some(s => s.toLowerCase().includes(q))
    ));
  }

  showApplyForm(projectId: number): void {
    this.activeApplyProjectId.set(projectId);
    this.applyForm.reset();
  }

  cancelApply(): void {
    this.activeApplyProjectId.set(null);
    this.applyForm.reset();
  }

  submitApplication(project: Project): void {
    if (this.applyForm.invalid) return;
    const freelancerId = this.authService.userId();
    if (!freelancerId) return;

    this.applyingTo.set(project.id!);
    const raw = this.applyForm.getRawValue();
    this.applicationService.apply({
      projectId: project.id!,
      freelancerId,
      coverLetter: raw.coverLetter!,
      proposedBudget: raw.proposedBudget!
    }).subscribe({
      next: () => {
        this.applyingTo.set(null);
        this.activeApplyProjectId.set(null);
        this.appliedIds.update(ids => new Set([...ids, project.id!]));
        this.notify.success('TOAST.APPLICATION_SENT');
      },
      error: () => {
        this.applyingTo.set(null);
      }
    });
  }
}
