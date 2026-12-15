import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';

const RADIUS = 34;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/** A key percentage drawn as a ring; "—" when there is nothing to measure yet. */
@Component({
  selector: 'app-stat-ring',
  standalone: true,
  imports: [TranslateModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <figure class="ring" [attr.data-ring]="labelKey()">
      <svg viewBox="0 0 80 80" role="img" [attr.aria-label]="(labelKey() | translate) + ' : ' + (value() === null ? '—' : value() + ' %')">
        <circle class="track" cx="40" cy="40" [attr.r]="radius" />
        @if (value() !== null) {
          <circle class="value" cx="40" cy="40" [attr.r]="radius" [attr.stroke]="color()"
                  [attr.stroke-dasharray]="circumference" [attr.stroke-dashoffset]="offset()" />
        }
        <text x="40" y="40" dominant-baseline="central" text-anchor="middle">{{ value() === null ? '—' : value() + '%' }}</text>
      </svg>
      <figcaption>
        <span class="label">{{ labelKey() | translate }}</span>
        @if (hintKey()) { <span class="hint">{{ hintKey()! | translate: hintParams() }}</span> }
      </figcaption>
    </figure>
  `,
  styles: [`
    .ring { margin: 0; display: flex; align-items: center; gap: 14px; }
    svg { width: 76px; height: 76px; flex: none; transform: rotate(-90deg); }
    circle { fill: none; stroke-width: 8; }
    .track { stroke: var(--surface-2); }
    .value { stroke-linecap: round; transition: stroke-dashoffset .5s ease; }
    text { transform: rotate(90deg); transform-origin: 40px 40px; fill: var(--text); font-family: var(--font-display); font-weight: 700; font-size: 16px; }
    figcaption { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
    .label { font-weight: 600; color: var(--text); }
    .hint { font-size: 13px; color: var(--text-muted); }
  `]
})
export class StatRingComponent {
  readonly value = input<number | null>(null);
  readonly labelKey = input.required<string>();
  readonly hintKey = input<string | null>(null);
  readonly hintParams = input<Record<string, unknown>>({});
  readonly color = input('var(--k-cobalt)');
  readonly radius = RADIUS;
  readonly circumference = CIRCUMFERENCE;
  readonly offset = computed(() => CIRCUMFERENCE * (1 - Math.min(Math.max(this.value() ?? 0, 0), 100) / 100));
}
