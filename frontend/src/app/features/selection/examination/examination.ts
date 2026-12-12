import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { TranslateModule } from '@ngx-translate/core';
import { finalize } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { SelectionService } from '../../../core/services/selection.service';
import { NotifyService } from '../../../core/services/notify.service';
import { Decision, Dossier, ReviewRequest, ReviewView, Verdict } from '../../../core/models/selection.model';
import { DossierStatusComponent } from '../../../shared/components/dossier-status/dossier-status';
import { ProofViewComponent } from '../../../shared/components/proof-view/proof-view';
import { LocalizedPipe } from '../../../shared/pipes/localized.pipe';
import { LocalDatePipe } from '../../../shared/pipes/local-date.pipe';

export interface OpinionDraft {
  verdict: Verdict | null;
  comment: string;
}

/** A review can be sent once every criterion has a verdict and a recommendation is chosen. */
export function reviewReady(criteriaIds: number[], opinions: Record<number, OpinionDraft>, recommendation: Decision | null): boolean {
  return !!recommendation && criteriaIds.length > 0 && criteriaIds.every(id => !!opinions[id]?.verdict);
}

/**
 * Review of one dossier by an assigned examiner (/selection/examens/:id): the proofs,
 * an opinion (Atteint / Pas encore, with a comment for the candidate) per criterion,
 * and a recommendation. Can be corrected until the decision.
 */
@Component({
  selector: 'app-examination',
  standalone: true,
  imports: [
    RouterLink, FormsModule, MatIconModule, MatProgressSpinnerModule, TranslateModule,
    DossierStatusComponent, ProofViewComponent, LocalizedPipe, LocalDatePipe
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './examination.html',
  styleUrl: './examination.scss'
})
export class ExaminationComponent implements OnInit {
  private readonly selection = inject(SelectionService);
  private readonly auth = inject(AuthService);
  private readonly notify = inject(NotifyService);
  private readonly route = inject(ActivatedRoute);

  readonly loading = signal(true);
  readonly failed = signal(false);
  readonly sending = signal(false);
  readonly dossier = signal<Dossier | null>(null);
  readonly opinions = signal<Record<number, OpinionDraft>>({});
  readonly recommendation = signal<Decision | null>(null);
  readonly comment = signal('');

  readonly verdicts: Verdict[] = ['ATTEINT', 'PAS_ENCORE'];
  readonly decisions: Decision[] = ['ADMIS', 'PAS_ENCORE'];

  /** My review of this dossier (an admin also sees the others'). */
  readonly mine = computed<ReviewView | null>(() =>
    this.dossier()?.reviews?.find(r => r.examiner.id === this.auth.userId()) ?? null);
  readonly editable = computed(() => this.dossier()?.status === 'EN_EXAMEN' && !!this.mine());
  readonly reached = computed(() => Object.values(this.opinions()).filter(o => o.verdict === 'ATTEINT').length);
  readonly ready = computed(() => {
    const d = this.dossier();
    return !!d && reviewReady(d.items.map(i => i.criterion.id), this.opinions(), this.recommendation());
  });

  ngOnInit(): void {
    this.selection.dossier(Number(this.route.snapshot.paramMap.get('id'))).subscribe({
      next: d => {
        this.dossier.set(d);
        this.prefill();
        this.loading.set(false);
      },
      error: () => {
        this.failed.set(true);
        this.loading.set(false);
      }
    });
  }

  opinion(criterionId: number): OpinionDraft {
    return this.opinions()[criterionId] ?? { verdict: null, comment: '' };
  }

  setVerdict(criterionId: number, verdict: Verdict): void {
    if (!this.editable()) return;
    this.opinions.update(o => ({ ...o, [criterionId]: { ...this.opinion(criterionId), verdict } }));
  }

  setComment(criterionId: number, comment: string): void {
    this.opinions.update(o => ({ ...o, [criterionId]: { ...this.opinion(criterionId), comment } }));
  }

  send(): void {
    const d = this.dossier();
    if (!d || !this.ready() || !this.editable()) return;
    const request: ReviewRequest = {
      recommendation: this.recommendation()!,
      comment: this.comment().trim() || null,
      opinions: d.items.map(i => ({
        criterionId: i.criterion.id,
        verdict: this.opinion(i.criterion.id).verdict!,
        comment: this.opinion(i.criterion.id).comment.trim() || null
      }))
    };
    this.sending.set(true);
    this.selection.review(d.id, request).pipe(finalize(() => this.sending.set(false))).subscribe({
      next: updated => {
        this.dossier.set(updated);
        this.notify.success('SELECTION.EXAM.SENT');
      },
      error: () => undefined
    });
  }

  private prefill(): void {
    const review = this.mine();
    if (!review) return;
    const opinions: Record<number, OpinionDraft> = {};
    for (const o of review.opinions ?? []) opinions[o.criterionId] = { verdict: o.verdict, comment: o.comment ?? '' };
    this.opinions.set(opinions);
    this.recommendation.set(review.recommendation ?? null);
    this.comment.set(review.comment ?? '');
  }
}
