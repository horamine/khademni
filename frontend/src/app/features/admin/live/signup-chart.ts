import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';
import { SignupDay } from '../../../core/models/admin-stats.model';
import { ThemeService } from '../../../core/services/theme.service';
import { labelIndexes, linePoints, niceMax, pathOf, ticks } from './chart-math';

/** Colours of the two series (docs/design/khademni-dashboard-admin.html). */
export const FREELANCE_COLOR = '#4169DD';
export const COMPANY_COLOR = '#C98309';

const BOX = { x: 40, y: 16, w: 588, h: 210 };

/**
 * « Inscriptions par jour »: two lines (freelances, companies), the name and last value at the
 * end of each line, a tooltip with the day under the pointer. Time runs left to right in both
 * languages, like the dates under it.
 */
@Component({
  selector: 'app-signup-chart',
  standalone: true,
  imports: [TranslateModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="chart" (mouseleave)="hover.set(null)">
      <svg viewBox="0 0 720 260" width="100%" role="img" dir="ltr"
        [attr.aria-label]="'LIVE.SIGNUPS_ARIA' | translate: { days: days().length }">
        @for (t of grid(); track t.value) {
          <line [attr.x1]="box.x" [attr.x2]="box.x + box.w" [attr.y1]="t.y" [attr.y2]="t.y" class="grid" />
          <text [attr.x]="box.x - 8" [attr.y]="t.y + 4" text-anchor="end" class="axis">{{ t.value }}</text>
        }
        @for (l of dateLabels(); track l.i) {
          <text [attr.x]="l.x" y="248" [attr.text-anchor]="l.anchor" class="axis">{{ l.text }}</text>
        }
        @if (hover() !== null) {
          <line [attr.x1]="freelancers()[hover()!].x" [attr.x2]="freelancers()[hover()!].x"
            [attr.y1]="box.y" [attr.y2]="box.y + box.h" class="guide" />
        }
        <path [attr.d]="companyPath()" fill="none" [attr.stroke]="companyColor" stroke-width="2"
          stroke-linejoin="round" stroke-linecap="round" />
        <path [attr.d]="freelancePath()" fill="none" [attr.stroke]="freelanceColor" stroke-width="2"
          stroke-linejoin="round" stroke-linecap="round" />
        @if (hover() !== null) {
          <circle [attr.cx]="companies()[hover()!].x" [attr.cy]="companies()[hover()!].y" r="4" [attr.fill]="companyColor" class="dot" />
          <circle [attr.cx]="freelancers()[hover()!].x" [attr.cy]="freelancers()[hover()!].y" r="4" [attr.fill]="freelanceColor" class="dot" />
        }
        @if (ends(); as e) {
          <circle [attr.cx]="e.x" [attr.cy]="e.freelanceY" r="4" [attr.fill]="freelanceColor" class="dot" />
          <circle [attr.cx]="e.x" [attr.cy]="e.companyY" r="4" [attr.fill]="companyColor" class="dot" />
          <text [attr.x]="e.x + 10" [attr.y]="e.freelanceLabelY" class="end">{{ 'LIVE.FREELANCES' | translate }} {{ e.freelances }}</text>
          <text [attr.x]="e.x + 10" [attr.y]="e.companyLabelY" class="end">{{ 'LIVE.COMPANIES' | translate }} {{ e.companies }}</text>
        }
        @for (z of zones(); track z.i) {
          <rect [attr.x]="z.x" [attr.y]="box.y" [attr.width]="z.w" [attr.height]="box.h" fill="transparent"
            (mouseenter)="hover.set(z.i)" />
        }
      </svg>
      @if (tooltip(); as tip) {
        <div class="tip" [style.left.%]="tip.left" [class.flip]="tip.left > 60" role="status">
          <strong>{{ tip.date }}</strong>
          <span><i [style.background]="freelanceColor"></i>{{ 'LIVE.FREELANCES' | translate }} : {{ tip.freelancers }}</span>
          <span><i [style.background]="companyColor"></i>{{ 'LIVE.COMPANIES' | translate }} : {{ tip.companies }}</span>
        </div>
      }
      <table class="sr-only">
        <caption>{{ 'LIVE.SIGNUPS_TITLE' | translate }}</caption>
        <tr><th scope="col">{{ 'LIVE.DAY' | translate }}</th><th scope="col">{{ 'LIVE.FREELANCES' | translate }}</th><th scope="col">{{ 'LIVE.COMPANIES' | translate }}</th></tr>
        @for (d of days(); track d.date) {
          <tr><td>{{ format(d.date, true) }}</td><td>{{ d.freelancers }}</td><td>{{ d.companies }}</td></tr>
        }
      </table>
    </div>
  `,
  styles: [`
    :host { display: block; }
    .chart { position: relative; }
    svg { display: block; overflow: visible; font-family: var(--font-body); direction: ltr; }
    .grid { stroke: var(--border); stroke-width: 1; }
    .guide { stroke: var(--text-muted); stroke-width: 1; stroke-dasharray: 3 3; }
    .axis { font-size: 11px; fill: var(--text-muted); }
    .end { font-size: 12px; fill: var(--text); }
    .dot { stroke: var(--surface); stroke-width: 2; }
    .tip {
      position: absolute; top: 4px; transform: translateX(12px); pointer-events: none; z-index: 2;
      background: var(--surface); border: 1px solid var(--border); border-radius: 10px; padding: 8px 10px;
      box-shadow: 0 6px 18px rgba(14, 21, 48, 0.12); font-size: 12px; display: flex; flex-direction: column; gap: 3px;
      white-space: nowrap;
      &.flip { transform: translateX(calc(-100% - 12px)); }
      strong { font-size: 13px; }
      span { display: inline-flex; align-items: center; gap: 6px; }
      i { width: 8px; height: 8px; border-radius: 50%; }
    }
  `]
})
export class SignupChartComponent {
  private readonly theme = inject(ThemeService);

  readonly days = input.required<SignupDay[]>();

  protected readonly box = BOX;
  protected readonly freelanceColor = FREELANCE_COLOR;
  protected readonly companyColor = COMPANY_COLOR;
  protected readonly hover = signal<number | null>(null);

  private readonly top = computed(() =>
    niceMax(Math.max(0, ...this.days().map(d => Math.max(d.freelancers, d.companies)))));

  protected readonly freelancers = computed(() => linePoints(this.days().map(d => d.freelancers), this.top(), BOX));
  protected readonly companies = computed(() => linePoints(this.days().map(d => d.companies), this.top(), BOX));
  protected readonly freelancePath = computed(() => pathOf(this.freelancers()));
  protected readonly companyPath = computed(() => pathOf(this.companies()));

  protected readonly grid = computed(() => ticks(this.top()).map(value => ({
    value, y: BOX.y + BOX.h - (BOX.h * value) / this.top()
  })));

  protected readonly dateLabels = computed(() => {
    const days = this.days();
    const points = this.freelancers();
    const last = days.length - 1;
    return labelIndexes(days.length).map(i => ({
      i, x: points[i].x, text: this.format(days[i].date),
      anchor: i === 0 ? 'start' : i === last ? 'end' : 'middle'
    }));
  });

  /** Hover zones, one per day, as wide as the gap between two days. */
  protected readonly zones = computed(() => {
    const points = this.freelancers();
    const step = points.length > 1 ? points[1].x - points[0].x : BOX.w;
    return points.map((p, i) => ({ i, x: p.x - step / 2, w: step }));
  });

  /** End of the lines: the last values, labels pushed apart when the lines end close together. */
  protected readonly ends = computed(() => {
    const f = this.freelancers();
    const c = this.companies();
    const days = this.days();
    if (!days.length) return null;
    const last = days[days.length - 1];
    const fy = f[f.length - 1].y;
    const cy = c[c.length - 1].y;
    let fLabel = fy + 4;
    let cLabel = cy + 4;
    if (Math.abs(fLabel - cLabel) < 14) {
      const mid = (fLabel + cLabel) / 2;
      // The bigger value stays above
      const freelanceAbove = last.freelancers >= last.companies;
      fLabel = mid + (freelanceAbove ? -7 : 7);
      cLabel = mid + (freelanceAbove ? 7 : -7);
    }
    return {
      x: f[f.length - 1].x, freelanceY: fy, companyY: cy,
      freelanceLabelY: fLabel, companyLabelY: cLabel,
      freelances: last.freelancers, companies: last.companies
    };
  });

  protected readonly tooltip = computed(() => {
    const i = this.hover();
    if (i === null) return null;
    const day = this.days()[i];
    const point = this.freelancers()[i];
    if (!day || !point) return null;
    return { left: (point.x / 720) * 100, date: this.format(day.date, true), freelancers: day.freelancers, companies: day.companies };
  });

  /** "16 nov." under the axis, "lundi 16 novembre" in the tooltip (day of the API, no time zone shift). */
  format(date: string, long = false): string {
    const [y, m, d] = date.split('-').map(Number);
    const options: Intl.DateTimeFormatOptions = long
      ? { weekday: 'long', day: 'numeric', month: 'long' }
      : { day: 'numeric', month: 'short' };
    return new Intl.DateTimeFormat(this.theme.locale(), { ...options, timeZone: 'UTC' }).format(new Date(Date.UTC(y, m - 1, d)));
  }
}
