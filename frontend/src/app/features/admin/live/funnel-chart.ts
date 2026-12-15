import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';
import { Funnel } from '../../../core/models/admin-stats.model';
import { ThemeService } from '../../../core/services/theme.service';
import { stepPercent } from './chart-math';
import { FREELANCE_COLOR } from './signup-chart';

const WIDTH = 460;
const BAR_MAX = 340;
const ROW = 52;

/**
 * « Entonnoir de la sélection »: the freelances signed up during the period, how many started
 * a dossier, deposited it, got admitted, each with its share of the step before. Mirrored in Arabic.
 */
@Component({
  selector: 'app-funnel-chart',
  standalone: true,
  imports: [TranslateModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg [attr.viewBox]="'0 0 ' + width + ' ' + height()" width="100%" role="img"
      [attr.aria-label]="'LIVE.FUNNEL_TITLE' | translate">
      @for (s of steps(); track s.key) {
        <text [attr.x]="x(0)" [attr.y]="s.y" [attr.text-anchor]="anchor('start')" class="label">{{ 'LIVE.FUNNEL.' + s.key | translate }}</text>
        <rect [attr.x]="rtl() ? width - s.w : 0" [attr.y]="s.y + 6" [attr.width]="s.w" height="18" rx="4" [attr.fill]="color">
          <title>{{ 'LIVE.FUNNEL.' + s.key | translate }} : {{ s.value }}</title>
        </rect>
        <text [attr.x]="x(s.w + 8)" [attr.y]="s.y + 20" [attr.text-anchor]="anchor('start')" class="value">{{ s.value }}</text>
        @if (s.percent !== null) {
          <text [attr.x]="x(width)" [attr.y]="s.y + 20" [attr.text-anchor]="anchor('end')" class="percent">
            {{ 'LIVE.OF_PREVIOUS' | translate: { percent: s.percent } }}
          </text>
        }
      }
    </svg>
  `,
  styles: [`
    :host { display: block; }
    svg { display: block; font-family: var(--font-body); direction: ltr; } /* anchors are physical: the mirroring is done by hand */
    .label { font-size: 12px; fill: var(--text); }
    .value { font-size: 13px; font-weight: 600; fill: var(--text); }
    .percent { font-size: 12px; fill: var(--text-muted); }
  `]
})
export class FunnelChartComponent {
  private readonly theme = inject(ThemeService);

  readonly funnel = input.required<Funnel>();

  protected readonly width = WIDTH;
  protected readonly color = FREELANCE_COLOR;
  protected readonly rtl = computed(() => this.theme.dir() === 'rtl');

  protected readonly steps = computed(() => {
    const f = this.funnel();
    const values: [string, number][] = [
      ['SIGNED_UP', f.signedUp], ['STARTED', f.dossierStarted], ['DEPOSITED', f.deposited], ['ADMITTED', f.admitted]
    ];
    const max = Math.max(1, f.signedUp, f.dossierStarted, f.deposited, f.admitted);
    return values.map(([key, value], i) => ({
      key, value, y: 14 + i * ROW,
      w: value === 0 ? 0 : Math.max(3, Math.round((BAR_MAX * value) / max * 10) / 10),
      percent: stepPercent(value, i === 0 ? null : values[i - 1][1])
    }));
  });

  protected readonly height = computed(() => this.steps().length * ROW + 4);

  /** Horizontal position from the start of the line (right in Arabic). */
  x(fromStart: number): number {
    return this.rtl() ? WIDTH - fromStart : fromStart;
  }

  anchor(a: 'start' | 'end'): 'start' | 'end' {
    return this.rtl() ? (a === 'start' ? 'end' : 'start') : a;
  }
}
