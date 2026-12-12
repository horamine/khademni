import { ChangeDetectionStrategy, Component, OnInit, inject, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { TranslateModule } from '@ngx-translate/core';
import { finalize, forkJoin } from 'rxjs';
import { SelectionService } from '../../../core/services/selection.service';
import { NotifyService } from '../../../core/services/notify.service';
import { Promotion, PromotionRequest, Trade } from '../../../core/models/selection.model';
import { LocalizedPipe } from '../../../shared/pipes/localized.pipe';
import { LocalDatePipe } from '../../../shared/pipes/local-date.pipe';

interface PromotionForm {
  id: number | null;
  name: string;
  opensOn: string;
  closesOn: string;
  /** trade id -> places (0 = not offered) */
  places: Record<number, number>;
}

/** Promotions (Djerba, Carthage…): dates and places per métier, with the members admitted. */
@Component({
  selector: 'app-admin-promotions',
  standalone: true,
  imports: [FormsModule, MatIconModule, TranslateModule, LocalizedPipe, LocalDatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="head">
      <p class="muted">{{ 'SELECTION.ADMIN.PROMOTIONS_INTRO' | translate }}</p>
      @if (!form()) {
        <button type="button" class="k-btn k-btn-primary k-btn-sm" (click)="edit(null)">
          <mat-icon aria-hidden="true">add</mat-icon>{{ 'SELECTION.ADMIN.NEW_PROMOTION' | translate }}
        </button>
      }
    </div>

    @if (form(); as f) {
      <form class="k-panel form" (ngSubmit)="save()">
        <h2 class="k-section-title">{{ (f.id ? 'SELECTION.ADMIN.EDIT_PROMOTION' : 'SELECTION.ADMIN.NEW_PROMOTION') | translate }}</h2>
        <div class="k-form-grid">
          <label class="k-field"><span>{{ 'SELECTION.ADMIN.NAME' | translate }}</span>
            <input name="name" required maxlength="60" [(ngModel)]="f.name" /></label>
          <label class="k-field"><span>{{ 'SELECTION.ADMIN.OPENS_ON' | translate }}</span>
            <input name="opensOn" type="date" required [(ngModel)]="f.opensOn" /></label>
          <label class="k-field"><span>{{ 'SELECTION.ADMIN.CLOSES_ON' | translate }}</span>
            <input name="closesOn" type="date" required [(ngModel)]="f.closesOn" /></label>
        </div>
        <h3 class="sub">{{ 'SELECTION.ADMIN.PLACES' | translate }}</h3>
        <div class="k-form-grid">
          @for (t of trades(); track t.id) {
            <label class="k-field"><span>{{ t | localized:'name' }}</span>
              <input type="number" min="0" max="999" [name]="'places-' + t.id" [(ngModel)]="f.places[t.id]" /></label>
          }
        </div>
        <p class="muted hint">{{ 'SELECTION.ADMIN.PLACES_HINT' | translate }}</p>
        <div class="k-actions">
          <button type="submit" class="k-btn k-btn-primary k-btn-sm" [disabled]="saving() || !valid(f)">{{ 'COMMON.SAVE' | translate }}</button>
          <button type="button" class="k-btn k-btn-outline k-btn-sm" (click)="form.set(null)">{{ 'COMMON.CANCEL' | translate }}</button>
        </div>
      </form>
    }

    <ul class="list">
      @for (p of promotions(); track p.id) {
        <li class="k-panel promo">
          <div class="promo-head">
            <span class="promo-name">{{ 'SELECTION.PROMOTION_NAME' | translate: { name: p.name } }}</span>
            @if (p.open) { <span class="open">{{ 'SELECTION.ADMIN.OPEN_NOW' | translate }}</span> }
            <span class="muted">{{ 'SELECTION.ADMIN.DATES' | translate: { from: (p.opensOn | localDate:'long'), to: (p.closesOn | localDate:'long') } }}</span>
            <button type="button" class="k-btn k-btn-outline k-btn-sm edit" (click)="edit(p)">{{ 'COMMON.EDIT' | translate }}</button>
          </div>
          <ul class="places">
            @for (pl of p.places; track pl.tradeId) {
              <li>
                <span>{{ tradeName(pl.tradeId) | localized:'name' }}</span>
                <span class="bar"><span class="fill" [style.width.%]="pl.places ? (pl.admitted * 100) / pl.places : 0"></span></span>
                <strong>{{ 'SELECTION.ADMIN.ADMITTED_OF' | translate: { admitted: pl.admitted, places: pl.places } }}</strong>
              </li>
            }
          </ul>
        </li>
      }
    </ul>
  `,
  styles: `
    .head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 18px; }
    .head p { margin: 0; max-width: 620px; }
    .form { display: flex; flex-direction: column; gap: 16px; margin-bottom: 24px; }
    .form .k-section-title { margin: 0; }
    .sub { margin: 4px 0 0; font-size: 16px; }
    .hint { margin: 0; font-size: 13px; }
    .list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 14px; }
    .promo-head { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 16px; margin-bottom: 14px; }
    .promo-name { font-family: var(--font-display); font-weight: 700; font-size: 20px; }
    .open { padding: 3px 10px; border-radius: 999px; background: var(--k-safran); color: var(--k-encre); font-size: 12px; font-weight: 700; }
    .edit { margin-inline-start: auto; }
    .places { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
    .places li { display: grid; grid-template-columns: minmax(120px, 220px) 1fr auto; align-items: center; gap: 12px; font-size: 14px; }
    .bar { height: 8px; border-radius: 999px; background: var(--k-papier); overflow: hidden; }
    .fill { display: block; height: 100%; background: var(--k-cobalt); border-radius: inherit; }
    @media (max-width: 767.98px) {
      .places li { grid-template-columns: 1fr auto; }
      .bar { grid-column: 1 / -1; grid-row: 2; }
      .edit { margin-inline-start: 0; }
    }
  `
})
export class AdminPromotionsComponent implements OnInit {
  private readonly selection = inject(SelectionService);
  private readonly notify = inject(NotifyService);

  readonly changed = output<Promotion[]>();
  readonly promotions = signal<Promotion[]>([]);
  readonly trades = signal<Trade[]>([]);
  readonly form = signal<PromotionForm | null>(null);
  readonly saving = signal(false);

  ngOnInit(): void {
    forkJoin({ promotions: this.selection.promotions(), trades: this.selection.trades() }).subscribe({
      next: ({ promotions, trades }) => {
        this.promotions.set(promotions);
        this.trades.set(trades);
      },
      error: () => undefined
    });
  }

  tradeName(id: number): Trade | undefined {
    return this.trades().find(t => t.id === id);
  }

  edit(p: Promotion | null): void {
    const places: Record<number, number> = {};
    for (const t of this.trades()) places[t.id] = p ? p.places.find(x => x.tradeId === t.id)?.places ?? 0 : 10;
    this.form.set({ id: p?.id ?? null, name: p?.name ?? '', opensOn: p?.opensOn ?? '', closesOn: p?.closesOn ?? '', places });
  }

  valid(f: PromotionForm): boolean {
    return !!f.name.trim() && !!f.opensOn && !!f.closesOn && Object.values(f.places).some(n => Number(n) > 0);
  }

  save(): void {
    const f = this.form();
    if (!f || !this.valid(f)) return;
    const places: Record<number, number> = {};
    for (const [id, n] of Object.entries(f.places)) if (Number(n) > 0) places[Number(id)] = Number(n);
    const request: PromotionRequest = { name: f.name.trim(), opensOn: f.opensOn, closesOn: f.closesOn, places };
    this.saving.set(true);
    (f.id ? this.selection.updatePromotion(f.id, request) : this.selection.createPromotion(request))
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: saved => {
          const list = f.id ? this.promotions().map(p => (p.id === saved.id ? saved : p)) : [saved, ...this.promotions()];
          this.promotions.set(list);
          this.changed.emit(list);
          this.form.set(null);
          this.notify.success('SELECTION.ADMIN.SAVED');
        },
        error: () => undefined
      });
  }
}
