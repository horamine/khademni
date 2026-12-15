import { ChangeDetectionStrategy, Component, OnInit, inject, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { TranslateModule } from '@ngx-translate/core';
import { NEWS_KINDS, NewsKind, PortNews } from '../../core/models/escale.model';
import { Promotion } from '../../core/models/selection.model';
import { EscaleService } from '../../core/services/escale.service';
import { NotifyService } from '../../core/services/notify.service';
import { SelectionService } from '../../core/services/selection.service';
import { ConfirmService } from '../../shared/components/confirm-dialog/confirm-dialog';
import { LocalDatePipe } from '../../shared/pipes/local-date.pipe';
import { LocalizedPipe } from '../../shared/pipes/localized.pipe';

/** Admin: « Nouvelles du port » (promotion, métier, partenaire, arrivés au port). */
@Component({
  selector: 'app-escales-admin',
  standalone: true,
  imports: [ReactiveFormsModule, MatIconModule, TranslateModule, LocalDatePipe, LocalizedPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="admin k-panel" data-escales-admin>
      <h2 class="k-section-title">{{ 'ESCALES.ADMIN.NEWS_TITLE' | translate }}</h2>
      <form [formGroup]="form" (ngSubmit)="publish()" class="news-form">
        <div class="k-form-grid">
          <label class="k-field">
            <span>{{ 'ESCALES.ADMIN.KIND' | translate }}</span>
            <select formControlName="kind" data-field="kind">
              @for (k of kinds; track k) { <option [value]="k">{{ 'ESCALES.NEWS.KIND.' + k | translate }}</option> }
            </select>
          </label>
          <label class="k-field">
            <span>{{ 'ESCALES.ADMIN.PROMOTION' | translate }}</span>
            <select formControlName="promotionId" data-field="promotionId">
              <option [ngValue]="null">—</option>
              @for (p of promotions(); track p.id) { <option [ngValue]="p.id">{{ p.name }}</option> }
            </select>
          </label>
        </div>
        @if (form.controls.kind.value !== 'ARRIVEES') {
          <div class="k-form-grid">
            <label class="k-field"><span>{{ 'ESCALES.ADMIN.TITLE_FR' | translate }}</span>
              <input formControlName="titleFr" maxlength="140" lang="fr" dir="ltr" data-field="titleFr" /></label>
            <label class="k-field"><span>{{ 'ESCALES.ADMIN.TITLE_AR' | translate }}</span>
              <input formControlName="titleAr" maxlength="140" lang="ar" dir="rtl" data-field="titleAr" /></label>
          </div>
        }
        <div class="k-form-grid">
          <label class="k-field"><span>{{ 'ESCALES.ADMIN.TEXT_FR' | translate }}</span>
            <textarea formControlName="textFr" rows="3" maxlength="700" lang="fr" dir="ltr"></textarea></label>
          <label class="k-field"><span>{{ 'ESCALES.ADMIN.TEXT_AR' | translate }}</span>
            <textarea formControlName="textAr" rows="3" maxlength="700" lang="ar" dir="rtl"></textarea></label>
        </div>
        <label class="k-field"><span>{{ 'ESCALES.ADMIN.LINK' | translate }}</span>
          <input formControlName="link" maxlength="300" dir="ltr" placeholder="/standard" /></label>
        <div class="k-actions">
          <button type="submit" class="k-btn k-btn-primary k-btn-sm" [disabled]="saving()">{{ 'ESCALES.ADMIN.PUBLISH' | translate }}</button>
        </div>
      </form>

      @if (news().length) {
        <ul class="news-list">
          @for (n of news(); track n.id) {
            <li>
              <span class="kind">{{ 'ESCALES.NEWS.KIND.' + n.kind | translate }}</span>
              <span class="what" dir="auto">{{ n.kind === 'ARRIVEES' ? n.promotion : (n | localized: 'title') }}</span>
              <time>{{ n.createdAt | localDate }}</time>
              <button type="button" class="link-btn" (click)="remove(n)">{{ 'ESCALES.DELETE' | translate }}</button>
            </li>
          }
        </ul>
      }
    </section>
  `,
  styles: [`
    .news-form { display: flex; flex-direction: column; gap: 12px; }
    textarea { resize: vertical; font: inherit; }
    .news-list { list-style: none; margin: 20px 0 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
    .news-list li { display: grid; grid-template-columns: auto minmax(0, 1fr) auto auto; gap: 12px; align-items: center;
      padding: 10px 0; border-top: 1px solid var(--border); }
    .kind { font-size: 13px; font-weight: 600; color: var(--k-cobalt); }
    .what { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    time { color: var(--text-muted); font-size: 13px; }
    .link-btn { border: 0; background: none; cursor: pointer; font: inherit; font-weight: 600; color: var(--k-cobalt); }
    @media (max-width: 600px) { .news-list li { grid-template-columns: minmax(0, 1fr) auto; } .kind, time { display: none; } }
  `]
})
export class EscalesAdminComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly escales = inject(EscaleService);
  private readonly selection = inject(SelectionService);
  private readonly notify = inject(NotifyService);
  private readonly confirm = inject(ConfirmService);

  /** A piece of news was published or removed: the feed reloads. */
  readonly changed = output<void>();

  readonly kinds = NEWS_KINDS;
  readonly news = signal<PortNews[]>([]);
  readonly promotions = signal<Promotion[]>([]);
  readonly saving = signal(false);

  readonly form = this.fb.group({
    kind: this.fb.nonNullable.control<NewsKind>('PROMOTION', Validators.required),
    promotionId: this.fb.control<number | null>(null),
    titleFr: [''],
    titleAr: [''],
    textFr: [''],
    textAr: [''],
    link: ['']
  });

  ngOnInit(): void {
    this.escales.news().subscribe(n => this.news.set(n));
    this.selection.promotions().subscribe(p => this.promotions.set(p));
  }

  publish(): void {
    this.saving.set(true);
    this.escales.createNews(this.form.getRawValue()).subscribe({
      next: n => {
        this.saving.set(false);
        this.news.update(list => [n, ...list]);
        this.form.reset({ kind: 'PROMOTION', promotionId: null, titleFr: '', titleAr: '', textFr: '', textAr: '', link: '' });
        this.notify.success('ESCALES.ADMIN.PUBLISHED');
        this.changed.emit();
      },
      error: () => this.saving.set(false)
    });
  }

  remove(n: PortNews): void {
    this.confirm.ask({ message: 'ESCALES.ADMIN.DELETE_CONFIRM', confirm: 'COMMON.DELETE', danger: true }).subscribe(ok => {
      if (!ok) return;
      this.escales.deleteNews(n.id).subscribe(() => {
        this.news.update(list => list.filter(x => x.id !== n.id));
        this.changed.emit();
      });
    });
  }
}
