import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';
import { BRAND } from '../../utils/brand-colors';

/** Compatibility as a ring from 0 to 100; its reasons are shown by app-match-reasons. */
@Component({
  selector: 'app-match-score-badge',
  standalone: true,
  imports: [TranslateModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="badge-container" role="img" [attr.aria-label]="'MATCH.SCORE_ARIA' | translate: { score: rounded() }">
      <svg viewBox="0 0 36 36" class="score-ring" aria-hidden="true">
        <circle cx="18" cy="18" r="15.9155" fill="none" class="ring-bg" stroke-width="3"/>
        <circle cx="18" cy="18" r="15.9155" fill="none"
          [attr.stroke]="color()" stroke-width="3"
          stroke-dasharray="100" stroke-linecap="round"
          [style.stroke-dashoffset]="100 - rounded()"
          transform="rotate(-90 18 18)"/>
      </svg>
      <span class="score-text" [style.color]="color()" aria-hidden="true">{{ rounded() }}</span>
    </div>
  `,
  styles: [`
    .badge-container { position: relative; width: 48px; height: 48px; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; }
    .score-ring { position: absolute; inset: 0; width: 100%; height: 100%; }
    .ring-bg { stroke: var(--k-track, rgba(128, 128, 128, 0.2)); }
    .score-text { position: relative; font-size: 13px; font-weight: 700; z-index: 1; }
  `]
})
export class MatchScoreBadgeComponent {
  readonly score = input<number | null | undefined>(0);
  readonly rounded = computed(() => Math.max(0, Math.min(100, Math.round(this.score() ?? 0))));
  readonly color = computed(() => {
    const s = this.rounded();
    if (s >= 75) return BRAND.success;
    if (s >= 50) return BRAND.cobalt;
    return BRAND.brun;
  });
}
