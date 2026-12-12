import {
  ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, input, output, signal
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { EMPTY, Observable, Subject, catchError, debounceTime, finalize, groupBy, mergeMap, switchMap, tap } from 'rxjs';
import { SelectionService } from '../../../../core/services/selection.service';
import { NotifyService } from '../../../../core/services/notify.service';
import { errorKey } from '../../../../core/utils/api-error';
import { Criterion, Dossier, DossierItem, MAX_TEXT_PROOF, Sponsorship } from '../../../../core/models/selection.model';
import { ConfirmService } from '../../../../shared/components/confirm-dialog/confirm-dialog';
import { StandardChecklistComponent } from '../../../../shared/components/standard-checklist/standard-checklist';
import { LocalizedPipe } from '../../../../shared/pipes/localized.pipe';
import { LocalDatePipe } from '../../../../shared/pipes/local-date.pipe';
import { ProofTypeIconPipe } from '../../../../shared/pipes/proof-type-icon.pipe';
import {
  ProofProblem, WizardStep, canSubmit, filledIds, firstOpenStep, progress, proofProblem, wizardSteps
} from '../dossier-steps';

/** Saving state of one proof, shown next to it. */
export type SaveState = 'idle' | 'pending' | 'saving' | 'saved' | 'error';

/** Wait after the last key before the draft is saved. */
export const AUTOSAVE_DELAY = 800;

/**
 * The dossier being written: one step per criterion with the proof expected, a progress
 * bar, the draft saved as the freelancer types, and the deposit once every proof is given.
 */
@Component({
  selector: 'app-dossier-wizard',
  standalone: true,
  imports: [
    FormsModule, MatIconModule, MatButtonModule, MatProgressSpinnerModule, TranslateModule,
    StandardChecklistComponent, LocalizedPipe, LocalDatePipe, ProofTypeIconPipe
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dossier-wizard.html',
  styleUrl: './dossier-wizard.scss'
})
export class DossierWizardComponent implements OnInit {
  private readonly selection = inject(SelectionService);
  private readonly notify = inject(NotifyService);
  private readonly confirm = inject(ConfirmService);
  private readonly translate = inject(TranslateService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly initial = input.required<Dossier>({ alias: 'dossier' });
  /** The dossier after each change (deposit included). */
  readonly changed = output<Dossier>();

  readonly dossier = signal<Dossier | null>(null);
  readonly stepIndex = signal(0);
  /** What the freelancer typed, per criterion (saved or not yet). */
  readonly values = signal<Record<number, string>>({});
  readonly saveStates = signal<Record<number, SaveState>>({});
  readonly lastSavedAt = signal<Date | null>(null);
  readonly uploading = signal<number | null>(null);
  readonly submitting = signal(false);
  readonly sponsorship = signal<Sponsorship | null>(null);
  readonly referralCode = signal('');
  readonly redeeming = signal(false);
  readonly referralError = signal<string | null>(null);

  readonly maxText = MAX_TEXT_PROOF;

  readonly steps = computed<WizardStep[]>(() => {
    const d = this.dossier();
    return d ? wizardSteps(d) : [];
  });
  readonly step = computed<WizardStep | null>(() => this.steps()[this.stepIndex()] ?? null);
  readonly item = computed<DossierItem | null>(() => {
    const s = this.step();
    const d = this.dossier();
    return s?.kind === 'CRITERION' && d ? d.items.find(i => i.criterion.id === s.criterion.id) ?? null : null;
  });
  readonly progress = computed(() => {
    const d = this.dossier();
    return d ? progress(d) : { done: 0, total: 0, percent: 0 };
  });
  readonly done = computed(() => {
    const d = this.dossier();
    return d ? filledIds(d) : [];
  });
  readonly criteria = computed<Criterion[]>(() => this.dossier()?.items.map(i => i.criterion) ?? []);
  readonly missing = computed(() => this.dossier()?.items.filter(i => !i.proof).map(i => i.criterion) ?? []);
  /** Something typed is not saved yet: the deposit waits for it. */
  readonly busy = computed(() =>
    Object.values(this.saveStates()).some(s => s === 'pending' || s === 'saving') || this.uploading() !== null);
  readonly canSubmit = computed(() => {
    const d = this.dossier();
    return !!d && canSubmit(d) && !this.busy() && !this.submitting();
  });

  private readonly edits = new Subject<{ criterionId: number; value: string }>();

  ngOnInit(): void {
    const d = this.initial();
    this.dossier.set(d);
    this.values.set(Object.fromEntries(d.items.map(i => [i.criterion.id, i.proof?.value ?? ''])));
    this.stepIndex.set(firstOpenStep(d));
    this.selection.mySponsorship().subscribe(s => this.sponsorship.set(s));

    // One autosave queue per criterion: the last value typed wins
    this.edits.pipe(
      groupBy(e => e.criterionId),
      mergeMap(group => group.pipe(
        debounceTime(AUTOSAVE_DELAY),
        switchMap(e => this.save(e.criterionId, e.value))
      )),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe();
  }

  // ---- navigation ----

  go(index: number): void {
    if (index < 0 || index >= this.steps().length) return;
    this.stepIndex.set(index);
    if (typeof window !== 'undefined') window.scrollTo?.({ top: 0, behavior: 'smooth' });
  }

  goToCriterion(criterionId: number): void {
    this.go(this.steps().findIndex(s => s.kind === 'CRITERION' && s.criterion.id === criterionId));
  }

  // ---- proofs ----

  value(criterionId: number): string {
    return this.values()[criterionId] ?? '';
  }

  state(criterionId: number): SaveState {
    return this.saveStates()[criterionId] ?? 'idle';
  }

  /** What is wrong with the value typed for a link, video or text criterion (null when fine). */
  problem(criterion: Criterion): ProofProblem {
    const value = this.value(criterion.id);
    if (!value.trim()) return null;
    return proofProblem(criterion.proofType, value);
  }

  onInput(criterion: Criterion, value: string): void {
    this.values.update(v => ({ ...v, [criterion.id]: value }));
    this.setState(criterion.id, 'pending');
    this.edits.next({ criterionId: criterion.id, value });
  }

  /** Saves (or removes) the proof typed for a criterion. Invalid values wait to be fixed. */
  private save(criterionId: number, value: string): Observable<unknown> {
    const d = this.dossier();
    const item = d?.items.find(i => i.criterion.id === criterionId);
    if (!d || !item) return EMPTY;
    const problem = proofProblem(item.criterion.proofType, value);
    let request: Observable<Dossier>;
    if (problem === 'EMPTY') {
      if (!item.proof) {
        this.setState(criterionId, 'idle');
        return EMPTY;
      }
      request = this.selection.deleteProof(d.id, criterionId);
    } else if (problem) {
      this.setState(criterionId, 'idle');
      return EMPTY;
    } else if (item.proof?.value === value.trim()) {
      this.setState(criterionId, 'saved');
      return EMPTY;
    } else {
      request = this.selection.putProof(d.id, criterionId, value.trim());
    }
    this.setState(criterionId, 'saving');
    return request.pipe(
      tap(updated => {
        this.apply(updated);
        this.setState(criterionId, 'saved');
        this.lastSavedAt.set(new Date());
      }),
      catchError((e: HttpErrorResponse) => {
        this.setState(criterionId, 'error');
        this.notify.error(errorKey(e, this.translate));
        return EMPTY;
      })
    );
  }

  onFile(criterion: Criterion, event: Event): void {
    const inputEl = event.target as HTMLInputElement;
    const file = inputEl.files?.[0];
    inputEl.value = '';
    const d = this.dossier();
    if (!file || !d) return;
    if (file.size > 5 * 1024 * 1024) {
      this.notify.error('ERRORS.PROOF_FILE_TOO_LARGE');
      return;
    }
    this.uploading.set(criterion.id);
    this.selection.uploadProof(d.id, criterion.id, file)
      .pipe(finalize(() => this.uploading.set(null)))
      .subscribe({
        next: updated => {
          this.apply(updated);
          this.setState(criterion.id, 'saved');
          this.lastSavedAt.set(new Date());
        },
        error: (e: HttpErrorResponse) => this.notify.error(errorKey(e, this.translate))
      });
  }

  removeFile(criterion: Criterion): void {
    const d = this.dossier();
    if (!d) return;
    this.uploading.set(criterion.id);
    this.selection.deleteProof(d.id, criterion.id)
      .pipe(finalize(() => this.uploading.set(null)))
      .subscribe({
        next: updated => this.apply(updated),
        error: (e: HttpErrorResponse) => this.notify.error(errorKey(e, this.translate))
      });
  }

  openFile(fileUrl: string): void {
    this.selection.proofFile(fileUrl).subscribe({
      next: blob => {
        const url = URL.createObjectURL(blob);
        window.open(url, '_blank', 'noopener');
        setTimeout(() => URL.revokeObjectURL(url), 60_000);
      },
      error: (e: HttpErrorResponse) => this.notify.error(errorKey(e, this.translate))
    });
  }

  // ---- referral code ----

  redeem(): void {
    const code = this.referralCode().trim();
    if (!code) return;
    this.redeeming.set(true);
    this.referralError.set(null);
    this.selection.redeem(code).pipe(finalize(() => this.redeeming.set(false))).subscribe({
      next: s => {
        this.sponsorship.set(s);
        this.referralCode.set('');
        this.notify.success('SELECTION.DOSSIER.REFERRAL_OK', { name: s.sponsorName ?? '' });
        const d = this.dossier();
        if (d) this.apply({ ...d, sponsored: true });
      },
      error: (e: HttpErrorResponse) => this.referralError.set(errorKey(e, this.translate))
    });
  }

  // ---- métier and deposit ----

  changeTrade(): void {
    const d = this.dossier();
    if (!d) return;
    this.confirm.ask({ message: 'SELECTION.DOSSIER.CHANGE_TRADE_CONFIRM', confirm: 'SELECTION.DOSSIER.CHANGE_TRADE', danger: true })
      .pipe(
        switchMap(ok => (ok ? this.selection.deleteDraft(d.id) : EMPTY)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: () => void this.router.navigate(['/freelancer/selection']),
        error: (e: HttpErrorResponse) => this.notify.error(errorKey(e, this.translate))
      });
  }

  submit(): void {
    const d = this.dossier();
    if (!d || !this.canSubmit()) return;
    this.confirm.ask({ message: 'SELECTION.DOSSIER.SUBMIT_CONFIRM', confirm: 'SELECTION.DOSSIER.SUBMIT' })
      .pipe(
        switchMap(ok => {
          if (!ok) return EMPTY;
          this.submitting.set(true);
          return this.selection.submit(d.id).pipe(finalize(() => this.submitting.set(false)));
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: updated => {
          this.notify.success('SELECTION.DOSSIER.SUBMITTED');
          this.apply(updated);
        },
        error: (e: HttpErrorResponse) => this.notify.error(errorKey(e, this.translate))
      });
  }

  private apply(updated: Dossier): void {
    this.dossier.set(updated);
    this.changed.emit(updated);
  }

  private setState(criterionId: number, state: SaveState): void {
    this.saveStates.update(s => ({ ...s, [criterionId]: state }));
  }
}
