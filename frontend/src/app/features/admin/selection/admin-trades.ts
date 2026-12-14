import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { TranslateModule } from '@ngx-translate/core';
import { EMPTY, finalize, switchMap } from 'rxjs';
import { SelectionService } from '../../../core/services/selection.service';
import { NotifyService } from '../../../core/services/notify.service';
import { ConfirmService } from '../../../shared/components/confirm-dialog/confirm-dialog';
import { Criterion, CriterionRequest, PROOF_TYPES, Trade, TradeRequest } from '../../../core/models/selection.model';
import { LocalizedPipe } from '../../../shared/pipes/localized.pipe';
import { ProofTypeIconPipe } from '../../../shared/pipes/proof-type-icon.pipe';

type TradeForm = TradeRequest & { id: number | null };
type CriterionForm = CriterionRequest & { id: number | null };

/** Métiers and their standard: the criteria, in FR and AR, with the proof expected for each. */
@Component({
  selector: 'app-admin-trades',
  standalone: true,
  imports: [FormsModule, MatIconModule, TranslateModule, LocalizedPipe, ProofTypeIconPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="layout">
      <aside class="trades">
        <ul>
          @for (t of trades(); track t.id) {
            <li>
              <button type="button" class="trade" [class.current]="current()?.id === t.id" [class.inactive]="!t.active" (click)="open(t)">
                {{ t | localized:'name' }}
                @if (!t.active) { <small>{{ 'SELECTION.ADMIN.INACTIVE' | translate }}</small> }
              </button>
            </li>
          }
        </ul>
        <button type="button" class="k-btn k-btn-outline k-btn-sm" (click)="editTrade(null)">
          <mat-icon aria-hidden="true">add</mat-icon>{{ 'SELECTION.ADMIN.NEW_TRADE' | translate }}
        </button>
      </aside>

      <div class="detail">
        @if (tradeForm(); as f) {
          <form class="k-panel form" (ngSubmit)="saveTrade()">
            <h2 class="k-section-title">{{ (f.id ? 'SELECTION.ADMIN.EDIT_TRADE' : 'SELECTION.ADMIN.NEW_TRADE') | translate }}</h2>
            <div class="k-form-grid">
              <label class="k-field"><span>{{ 'SELECTION.ADMIN.CODE' | translate }}</span>
                <input name="code" required maxlength="40" dir="ltr" [(ngModel)]="f.code" /></label>
              <label class="k-field"><span>{{ 'SELECTION.ADMIN.NAME_FR' | translate }}</span>
                <input name="nameFr" required maxlength="80" dir="ltr" [(ngModel)]="f.nameFr" /></label>
              <label class="k-field"><span>{{ 'SELECTION.ADMIN.NAME_AR' | translate }}</span>
                <input name="nameAr" required maxlength="80" dir="rtl" lang="ar" [(ngModel)]="f.nameAr" /></label>
            </div>
            <label class="check"><input type="checkbox" name="active" [(ngModel)]="f.active" /> {{ 'SELECTION.ADMIN.ACTIVE' | translate }}</label>
            <div class="k-actions">
              <button type="submit" class="k-btn k-btn-primary k-btn-sm" [disabled]="saving() || !f.code.trim() || !f.nameFr.trim() || !f.nameAr.trim()">{{ 'COMMON.SAVE' | translate }}</button>
              <button type="button" class="k-btn k-btn-outline k-btn-sm" (click)="tradeForm.set(null)">{{ 'COMMON.CANCEL' | translate }}</button>
            </div>
          </form>
        } @else if (current(); as t) {
          <div class="trade-head">
            <h2 class="k-section-title">{{ t | localized:'name' }} <code dir="ltr">{{ t.code }}</code></h2>
            <button type="button" class="k-btn k-btn-outline k-btn-sm" (click)="editTrade(t)">{{ 'COMMON.EDIT' | translate }}</button>
          </div>
          <p class="muted">{{ 'SELECTION.ADMIN.STANDARD_INTRO' | translate }}</p>
          <ol class="criteria">
            @for (c of criteria(); track c.id; let i = $index) {
              <li class="k-panel criterion">
                <span class="num">{{ i + 1 }}</span>
                <div class="c-text">
                  <strong>{{ c.titleFr }}</strong>
                  <strong dir="rtl" lang="ar">{{ c.titleAr }}</strong>
                  <span class="type"><mat-icon aria-hidden="true">{{ c.proofType | proofTypeIcon }}</mat-icon>{{ 'SELECTION.PROOF_TYPES.' + c.proofType | translate }}</span>
                </div>
                <div class="c-actions">
                  <button type="button" class="icon" (click)="editCriterion(c)" [attr.aria-label]="'COMMON.EDIT' | translate"><mat-icon>edit</mat-icon></button>
                  <button type="button" class="icon" (click)="removeCriterion(c)" [attr.aria-label]="'COMMON.DELETE' | translate"><mat-icon>delete</mat-icon></button>
                </div>
              </li>
            }
          </ol>

          @if (criterionForm(); as f) {
            <form class="k-panel form" (ngSubmit)="saveCriterion()">
              <h3 class="sub">{{ (f.id ? 'SELECTION.ADMIN.EDIT_CRITERION' : 'SELECTION.ADMIN.NEW_CRITERION') | translate }}</h3>
              <div class="k-form-grid">
                <label class="k-field"><span>{{ 'SELECTION.ADMIN.TITLE_FR' | translate }}</span>
                  <input name="titleFr" required maxlength="160" dir="ltr" [(ngModel)]="f.titleFr" /></label>
                <label class="k-field"><span>{{ 'SELECTION.ADMIN.TITLE_AR' | translate }}</span>
                  <input name="titleAr" required maxlength="160" dir="rtl" lang="ar" [(ngModel)]="f.titleAr" /></label>
                <label class="k-field"><span>{{ 'SELECTION.ADMIN.DESC_FR' | translate }}</span>
                  <textarea name="descriptionFr" rows="3" maxlength="1000" dir="ltr" [(ngModel)]="f.descriptionFr"></textarea></label>
                <label class="k-field"><span>{{ 'SELECTION.ADMIN.DESC_AR' | translate }}</span>
                  <textarea name="descriptionAr" rows="3" maxlength="1000" dir="rtl" lang="ar" [(ngModel)]="f.descriptionAr"></textarea></label>
                <label class="k-field"><span>{{ 'SELECTION.ADMIN.PROOF_TYPE' | translate }}</span>
                  <select name="proofType" [(ngModel)]="f.proofType">
                    @for (p of proofTypes; track p) { <option [value]="p">{{ 'SELECTION.PROOF_TYPES.' + p | translate }}</option> }
                  </select></label>
              </div>
              <div class="k-actions">
                <button type="submit" class="k-btn k-btn-primary k-btn-sm" [disabled]="saving() || !f.titleFr.trim() || !f.titleAr.trim()">{{ 'COMMON.SAVE' | translate }}</button>
                <button type="button" class="k-btn k-btn-outline k-btn-sm" (click)="criterionForm.set(null)">{{ 'COMMON.CANCEL' | translate }}</button>
              </div>
            </form>
          } @else {
            <button type="button" class="k-btn k-btn-outline k-btn-sm" (click)="editCriterion(null)">
              <mat-icon aria-hidden="true">add</mat-icon>{{ 'SELECTION.ADMIN.NEW_CRITERION' | translate }}
            </button>
          }
        }
      </div>
    </div>
  `,
  styles: `
    .layout { display: grid; grid-template-columns: 240px 1fr; gap: 28px; align-items: start; }
    .trades { display: flex; flex-direction: column; gap: 14px; }
    .trades ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 4px; }
    .trade {
      width: 100%; text-align: start; padding: 10px 14px; border: none; border-radius: 12px; background: none;
      color: var(--text); font: 600 15px/1.3 var(--font-body); cursor: pointer;
      display: flex; flex-direction: column; gap: 2px;
      &:hover { background: var(--surface-2); }
      &.current { background: var(--k-encre); color: var(--k-creme); }
      &.inactive { opacity: 0.6; }
      small { font-weight: 400; font-size: 12px; }
    }
    :host-context([data-theme="dark"]) .trade.current { background: var(--k-creme); color: var(--k-encre); }
    .detail { display: flex; flex-direction: column; gap: 14px; min-width: 0; }
    .detail > .muted { margin: 0; }
    .trade-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; }
    .trade-head .k-section-title { margin: 0; }
    code { font-size: 13px; color: var(--text-muted); margin-inline-start: 8px; }
    .form { display: flex; flex-direction: column; gap: 14px; }
    .form .k-section-title, .sub { margin: 0; }
    .check { display: inline-flex; align-items: center; gap: 8px; font-weight: 600; }
    .criteria { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
    .criterion { display: flex; align-items: flex-start; gap: 14px; padding: 14px 18px; }
    .num { flex: 0 0 auto; width: 30px; height: 30px; border-radius: 50%; border: 2px solid var(--text); display: inline-flex; align-items: center; justify-content: center; font-weight: 700; }
    .c-text { flex: 1; display: flex; flex-direction: column; gap: 4px; min-width: 0; }
    .type { display: inline-flex; align-items: center; gap: 4px; font-size: 13px; color: var(--text-muted);
      mat-icon { font-size: 16px; width: 16px; height: 16px; } }
    .c-actions { display: flex; gap: 2px; }
    .icon { border: none; background: none; color: var(--text-muted); cursor: pointer; padding: 6px; border-radius: 8px;
      &:hover { color: var(--text); background: var(--surface-2); } }
    @media (max-width: 767.98px) { .layout { grid-template-columns: 1fr; } }
  `
})
export class AdminTradesComponent implements OnInit {
  private readonly selection = inject(SelectionService);
  private readonly notify = inject(NotifyService);
  private readonly confirm = inject(ConfirmService);

  readonly proofTypes = PROOF_TYPES;
  readonly trades = signal<Trade[]>([]);
  readonly current = signal<Trade | null>(null);
  readonly criteria = signal<Criterion[]>([]);
  readonly tradeForm = signal<TradeForm | null>(null);
  readonly criterionForm = signal<CriterionForm | null>(null);
  readonly saving = signal(false);

  ngOnInit(): void {
    this.selection.trades().subscribe({
      next: t => {
        this.trades.set(t);
        if (t.length) this.open(t[0]);
      },
      error: () => undefined
    });
  }

  open(t: Trade): void {
    this.current.set(t);
    this.tradeForm.set(null);
    this.criterionForm.set(null);
    this.selection.standard(t.id).subscribe({ next: s => this.criteria.set(s.criteria), error: () => undefined });
  }

  editTrade(t: Trade | null): void {
    this.tradeForm.set({ id: t?.id ?? null, code: t?.code ?? '', nameFr: t?.nameFr ?? '', nameAr: t?.nameAr ?? '', active: t?.active ?? true });
  }

  saveTrade(): void {
    const f = this.tradeForm();
    if (!f) return;
    const request: TradeRequest = { code: f.code.trim().toUpperCase(), nameFr: f.nameFr.trim(), nameAr: f.nameAr.trim(), active: f.active };
    this.saving.set(true);
    (f.id ? this.selection.updateTrade(f.id, request) : this.selection.createTrade(request))
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: saved => {
          this.trades.set(f.id ? this.trades().map(t => (t.id === saved.id ? saved : t)) : [...this.trades(), saved]);
          this.open(saved);
          this.notify.success('SELECTION.ADMIN.SAVED');
        },
        error: () => undefined
      });
  }

  editCriterion(c: Criterion | null): void {
    this.criterionForm.set({
      id: c?.id ?? null, titleFr: c?.titleFr ?? '', titleAr: c?.titleAr ?? '',
      descriptionFr: c?.descriptionFr ?? '', descriptionAr: c?.descriptionAr ?? '',
      proofType: c?.proofType ?? 'LINK', position: c?.position ?? null
    });
  }

  saveCriterion(): void {
    const f = this.criterionForm();
    const t = this.current();
    if (!f || !t) return;
    const request: CriterionRequest = {
      titleFr: f.titleFr.trim(), titleAr: f.titleAr.trim(),
      descriptionFr: f.descriptionFr?.trim() || null, descriptionAr: f.descriptionAr?.trim() || null,
      proofType: f.proofType, position: f.position
    };
    this.saving.set(true);
    (f.id ? this.selection.updateCriterion(t.id, f.id, request) : this.selection.addCriterion(t.id, request))
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.criterionForm.set(null);
          this.open(t);
          this.notify.success('SELECTION.ADMIN.SAVED');
        },
        error: () => undefined
      });
  }

  removeCriterion(c: Criterion): void {
    const t = this.current();
    if (!t) return;
    this.confirm.ask({ message: 'SELECTION.ADMIN.DELETE_CRITERION_TEXT', confirm: 'COMMON.DELETE', danger: true })
      .pipe(switchMap(ok => (ok ? this.selection.deleteCriterion(t.id, c.id) : EMPTY)))
      .subscribe({ next: () => this.open(t), error: () => undefined });
  }
}
