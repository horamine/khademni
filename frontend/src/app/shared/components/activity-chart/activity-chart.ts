import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { BaseChartDirective } from 'ng2-charts';
import { ChartConfiguration } from 'chart.js';
import { map, startWith } from 'rxjs';
import { ThemeService } from '../../../core/services/theme.service';
import { Dated, histogram, Period, PERIODS } from '../../../core/utils/histogram';
import { withDirection } from '../../../core/utils/chart-utils';
import { BRAND } from '../../utils/brand-colors';

export interface StatusFilter {
  /** Label: the translation key of the choice. */
  labelKey: string;
  /** Statuses counted by this choice (several for "terminés": CLOSED and COMPLETED). */
  statuses: string[];
}

/** Histogram of a dashboard, filtered by period (7 d / 30 d / 6 months) and by status. */
@Component({
  selector: 'app-activity-chart',
  standalone: true,
  imports: [TranslateModule, BaseChartDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="chart-card activity" data-guide="chart" [attr.aria-labelledby]="'activity-title'">
      <header class="head">
        <div>
          <h2 id="activity-title" class="chart-title">{{ titleKey() | translate }}</h2>
          <p class="chart-subtitle" data-total>{{ totalKey() | translate: { count: chart().total } }}</p>
        </div>
      </header>
      <div class="filters">
        <div class="periods" role="radiogroup" [attr.aria-label]="'DASHBOARD.FILTER_PERIOD' | translate">
          @for (p of periods; track p) {
            <button type="button" role="radio" class="chip" [attr.aria-checked]="period() === p" [attr.data-period]="p"
                    (click)="period.set(p)">{{ 'DASHBOARD.PERIOD.' + p | translate }}</button>
          }
        </div>
        <label class="status">
          <span class="sr-only">{{ 'DASHBOARD.FILTER_STATUS' | translate }}</span>
          <select [value]="statusIndex()" (change)="statusIndex.set(+$any($event.target).value)" data-status-filter>
            <option value="-1">{{ 'DASHBOARD.ALL_STATUSES' | translate }}</option>
            @for (s of statusFilters(); track s.labelKey; let i = $index) {
              <option [value]="i">{{ s.labelKey | translate }}</option>
            }
          </select>
        </label>
      </div>
      <div class="canvas">
        <canvas baseChart type="bar" [data]="data()" [options]="options()"></canvas>
      </div>
    </section>
  `,
  styles: [`
    :host { display: block; min-width: 0; }
    .activity { height: 100%; box-sizing: border-box; }
    .head { display: flex; justify-content: space-between; gap: 12px; }
    h2 { margin: 0; }
    .filters { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; margin: 12px 0; }
    .periods { display: inline-flex; gap: 4px; padding: 4px; border-radius: var(--radius-pill); background: var(--surface-2); }
    .chip { border: 0; background: transparent; padding: 6px 14px; border-radius: var(--radius-pill); font: inherit; font-size: 14px;
      font-weight: 600; color: var(--text-soft); cursor: pointer; }
    .chip[aria-checked='true'] { background: var(--k-encre); color: var(--k-creme); }
    [data-theme='dark'] .chip[aria-checked='true'] { background: var(--k-creme); color: var(--k-encre); }
    .chip:focus-visible, select:focus-visible { outline: 3px solid var(--k-safran); outline-offset: 1px; }
    select { font: inherit; font-size: 14px; padding: 7px 12px; border-radius: var(--radius-pill); border: 1.5px solid var(--border);
      background: var(--surface); color: var(--text); }
    .canvas { position: relative; height: 220px; }
    .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
  `]
})
export class ActivityChartComponent {
  private readonly theme = inject(ThemeService);
  private readonly translate = inject(TranslateService);

  readonly items = input.required<Dated[]>();
  readonly titleKey = input.required<string>();
  /** "{{count}} candidatures sur la période". */
  readonly totalKey = input.required<string>();
  readonly statusFilters = input<StatusFilter[]>([]);

  readonly periods = PERIODS;
  readonly period = signal<Period>('30d');
  /** -1: every status. */
  readonly statusIndex = signal(-1);
  /** Month and day names follow the language. */
  private readonly lang = toSignal(this.translate.onLangChange.pipe(map(e => e.lang), startWith(this.translate.getCurrentLang())));

  readonly chart = computed(() => {
    this.lang();
    const filter = this.statusFilters()[this.statusIndex()];
    return histogram(this.items(), this.period(), filter?.statuses ?? [], new Date(), this.theme.locale());
  });

  readonly data = computed<ChartConfiguration<'bar'>['data']>(() => ({
    labels: this.chart().labels,
    datasets: [{
      data: this.chart().data,
      label: this.translate.instant(this.titleKey()),
      backgroundColor: BRAND.cobalt,
      borderRadius: 6,
      maxBarThickness: 28
    }]
  }));

  readonly options = computed<ChartConfiguration<'bar'>['options']>(() => withDirection({
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      x: { grid: { display: false }, ticks: { autoSkip: true, maxRotation: 0 } },
      y: { beginAtZero: true, ticks: { stepSize: 1, precision: 0 } }
    }
  }, this.theme.dir() === 'rtl'));
}
