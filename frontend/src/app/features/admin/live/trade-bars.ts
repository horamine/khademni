import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { TradeProjects } from '../../../core/models/admin-stats.model';
import { ThemeService } from '../../../core/services/theme.service';
import { FREELANCE_COLOR } from './signup-chart';

const WIDTH = 460;
const LABEL = 150;
const BAR_MAX = 270;
const ROW = 34;
/** Métiers shown; the others are added up in « Autres ». */
export const TRADE_ROWS = 6;

/** « Projets publiés par métier »: one bar per métier, the biggest first. Mirrored in Arabic. */
@Component({
  selector: 'app-trade-bars',
  standalone: true,
  imports: [TranslateModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg [attr.viewBox]="'0 0 ' + width + ' ' + height()" width="100%" role="img"
      [attr.aria-label]="'LIVE.TRADES_TITLE' | translate">
      @for (r of rows(); track r.name) {
        <text [attr.x]="x(0)" [attr.y]="r.y + 12" [attr.text-anchor]="anchor()" class="label">{{ r.name }}</text>
        <rect [attr.x]="rtl() ? width - label - r.w : label" [attr.y]="r.y" [attr.width]="r.w" height="16" rx="4" [attr.fill]="color">
          <title>{{ 'LIVE.TRADE_TOOLTIP' | translate: { name: r.name, count: r.count } }}</title>
        </rect>
        <text [attr.x]="x(label + r.w + 8)" [attr.y]="r.y + 13" [attr.text-anchor]="anchor()" class="value">{{ r.count }}</text>
      }
    </svg>
  `,
  styles: [`
    :host { display: block; }
    svg { display: block; font-family: var(--font-body); direction: ltr; } /* anchors are physical: the mirroring is done by hand */
    .label { font-size: 12px; fill: var(--text); }
    .value { font-size: 12px; fill: var(--text); }
  `]
})
export class TradeBarsComponent {
  private readonly theme = inject(ThemeService);
  private readonly translate = inject(TranslateService);

  readonly trades = input.required<TradeProjects[]>();

  protected readonly width = WIDTH;
  protected readonly label = LABEL;
  protected readonly color = FREELANCE_COLOR;
  protected readonly rtl = computed(() => this.theme.dir() === 'rtl');

  protected readonly rows = computed(() => {
    const ar = this.theme.lang() === 'ar';
    const named = this.trades().map(t => ({
      name: (ar ? t.nameAr : t.nameFr) ?? t.nameFr ?? (t.code === null ? this.translate.instant('LIVE.NO_TRADE') : t.code),
      count: t.count
    }));
    const shown = named.slice(0, TRADE_ROWS);
    const rest = named.slice(TRADE_ROWS).reduce((sum, t) => sum + t.count, 0);
    if (rest > 0) shown.push({ name: this.translate.instant('LIVE.OTHER_TRADES'), count: rest });
    const max = Math.max(1, ...shown.map(r => r.count));
    return shown.map((r, i) => ({ ...r, y: 6 + i * ROW, w: Math.max(3, Math.round((BAR_MAX * r.count) / max * 10) / 10) }));
  });

  protected readonly height = computed(() => Math.max(1, this.rows().length) * ROW);

  x(fromStart: number): number {
    return this.rtl() ? WIDTH - fromStart : fromStart;
  }

  anchor(): 'start' | 'end' {
    return this.rtl() ? 'end' : 'start';
  }
}
