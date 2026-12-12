import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { TranslateModule } from '@ngx-translate/core';
import { EMPTY, finalize, switchMap } from 'rxjs';
import { SelectionService } from '../../../core/services/selection.service';
import { NotifyService } from '../../../core/services/notify.service';
import { Decision, Dossier, Person, ReviewView, Verdict } from '../../../core/models/selection.model';
import { ConfirmService } from '../../../shared/components/confirm-dialog/confirm-dialog';
import { DossierStatusComponent } from '../../../shared/components/dossier-status/dossier-status';
import { ProofViewComponent } from '../../../shared/components/proof-view/proof-view';
import { LocalizedPipe } from '../../../shared/pipes/localized.pipe';
import { LocalDatePipe } from '../../../shared/pipes/local-date.pipe';

export const EXAMINERS_PER_DOSSIER = 2;

/**
 * One dossier for the admin (/admin/selection/dossiers/:id): choose the 2 examiners,
 * read their opinions criterion by criterion, then decide.
 */
@Component({
  selector: 'app-admin-dossier',
  standalone: true,
  imports: [
    RouterLink, FormsModule, MatIconModule, MatProgressSpinnerModule, TranslateModule,
    DossierStatusComponent, ProofViewComponent, LocalizedPipe, LocalDatePipe
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './admin-dossier.html',
  styleUrl: './admin-dossier.scss'
})
export class AdminDossierComponent implements OnInit {
  private readonly selection = inject(SelectionService);
  private readonly notify = inject(NotifyService);
  private readonly confirm = inject(ConfirmService);
  private readonly route = inject(ActivatedRoute);

  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly dossier = signal<Dossier | null>(null);
  readonly eligible = signal<Person[]>([]);
  readonly chosen = signal<number[]>([]);
  readonly decision = signal<Decision | null>(null);
  readonly comment = signal('');
  readonly decisions: Decision[] = ['ADMIS', 'PAS_ENCORE'];

  readonly reviews = computed<ReviewView[]>(() => this.dossier()?.reviews ?? []);
  readonly sent = computed(() => this.reviews().filter(r => !!r.submittedAt));
  /** Examiners can be (re)assigned until a review is sent. */
  readonly canAssign = computed(() => {
    const d = this.dossier();
    return !!d && (d.status === 'DEPOSE' || (d.status === 'EN_EXAMEN' && this.sent().length === 0));
  });
  readonly canDecide = computed(() => this.dossier()?.status === 'EN_EXAMEN' && this.sent().length === EXAMINERS_PER_DOSSIER);

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.selection.dossier(id).subscribe({
      next: d => {
        this.set(d);
        this.loading.set(false);
        if (this.canAssign()) this.selection.eligibleExaminers(id).subscribe({ next: e => this.eligible.set(e), error: () => undefined });
      },
      error: () => this.loading.set(false)
    });
  }

  toggle(id: number): void {
    const c = this.chosen();
    if (c.includes(id)) this.chosen.set(c.filter(x => x !== id));
    else if (c.length < EXAMINERS_PER_DOSSIER) this.chosen.set([...c, id]);
  }

  assign(): void {
    const d = this.dossier();
    if (!d || this.chosen().length !== EXAMINERS_PER_DOSSIER) return;
    this.busy.set(true);
    this.selection.assignExaminers(d.id, this.chosen()).pipe(finalize(() => this.busy.set(false))).subscribe({
      next: updated => {
        this.set(updated);
        this.notify.success('SELECTION.ADMIN.ASSIGNED');
      },
      error: () => undefined
    });
  }

  /** The verdict of an examiner on a criterion. */
  verdict(review: ReviewView, criterionId: number): Verdict | null {
    return review.opinions?.find(o => o.criterionId === criterionId)?.verdict ?? null;
  }

  opinionComment(review: ReviewView, criterionId: number): string | null {
    return review.opinions?.find(o => o.criterionId === criterionId)?.comment ?? null;
  }

  decide(): void {
    const d = this.dossier();
    const decision = this.decision();
    if (!d || !decision || !this.canDecide()) return;
    this.confirm.ask({
      message: decision === 'ADMIS' ? 'SELECTION.ADMIN.DECIDE_ADMIS_CONFIRM' : 'SELECTION.ADMIN.DECIDE_NOT_YET_CONFIRM',
      confirm: 'SELECTION.ADMIN.DECIDE'
    }).pipe(
      switchMap(ok => {
        if (!ok) return EMPTY;
        this.busy.set(true);
        return this.selection.decide(d.id, decision, this.comment().trim() || null).pipe(finalize(() => this.busy.set(false)));
      })
    ).subscribe({
      next: updated => {
        this.set(updated);
        this.notify.success('SELECTION.ADMIN.DECIDED');
      },
      error: () => undefined
    });
  }

  private set(d: Dossier): void {
    this.dossier.set(d);
    this.chosen.set((d.reviews ?? []).map(r => r.examiner.id));
    // Both recommendations agree: the decision is pre-selected, the admin still confirms
    const recs = new Set((d.reviews ?? []).filter(r => r.submittedAt).map(r => r.recommendation));
    if (recs.size === 1 && (d.reviews ?? []).every(r => r.submittedAt)) this.decision.set([...recs][0] ?? null);
  }
}
