import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';

/**
 * Progress of a mission as a dotted route: the boat sails toward the island as the mission advances;
 * once the mission is paid, the route ends on a green dot. Read as « Avancement 70 % ».
 * Mirrored in Arabic: the boat sails left.
 */
@Component({
  selector: 'kh-route',
  standalone: true,
  imports: [TranslateModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.payee]': 'payee()' },
  template: `
    <span class="route" role="img"
      [attr.aria-label]="(payee() ? 'KH.ROUTE.LABEL_PAID' : 'KH.ROUTE.LABEL') | translate: { value: pourcent() }">
    <svg viewBox="0 0 170 26" width="118" height="18" aria-hidden="true" focusable="false">
      <path d="M6 18 L158 18" stroke="#2340A8" stroke-width="2" stroke-dasharray="1 6" stroke-linecap="round" opacity="0.35"/>
      <path [attr.d]="'M6 18 L' + bateauX() + ' 18'" stroke="#2340A8" stroke-width="2" stroke-dasharray="1 6" stroke-linecap="round"/>
      @if (payee()) {
        <circle class="point" cx="162" cy="18" r="5" fill="#2E7D4F"/>
      } @else {
        <g class="ile">
          <path d="M158.4 17.5 L165.9 17.5 L165.9 12.5 L158.4 12.5 Z" fill="#F1ECE3" stroke="#0E1530" stroke-width="1.6"/>
          <path d="M161.9 12.5 A2.1 2.1 0 0 1 166.1 12.5 Z" fill="#F1ECE3" stroke="#0E1530" stroke-width="1.6"/>
          <path d="M159.8 17.5 L159.8 15.2 A0.8 0.8 0 0 1 161.3 15.2 L161.3 17.5 Z" fill="#2340A8"/>
          <path d="M166.0 18.2 Q166.8 13.8 165.8 9.8" fill="none" stroke="#0E1530" stroke-width="2.2" stroke-linecap="round"/>
          <path d="M165.8 9.8 Q163.6 8.5 161.5 10.0 M165.8 9.8 Q164.6 6.4 163.5 7.6 M165.8 9.8 Q166.9 6.4 168.0 7.6 M165.8 9.8 Q167.9 8.5 170.0 10.0" fill="none" stroke="#0E1530" stroke-width="2.2" stroke-linecap="round"/>
        </g>
        <g class="bateau" [attr.transform]="'translate(' + (bateauX() - 132) + ' -5)'">
          <path d="M126.0 13.4 L134.6 3.4 L131.0 18.2 Z" fill="#F1ECE3" stroke="#0E1530" stroke-width="1.6"/>
          <path d="M131.8 18.6 L131.8 5.6 L142.2 18.6 Z" fill="#F1ECE3" stroke="#0E1530" stroke-width="1.6"/>
          <path d="M131.4 20 L131.4 5.0" stroke="#0E1530" stroke-width="1.5" stroke-linecap="round"/>
          <path d="M120.0 20.0 L144.0 20.0 L141.0 23.4 L122.4 23.4 Z" fill="#0E1530"/>
        </g>
      }
    </svg>
    <span class="valeur" aria-hidden="true">{{ pourcent() }} %</span>
    </span>
  `,
  styles: [`
    :host { display: inline-flex; vertical-align: middle; }
    .route { display: inline-flex; align-items: center; gap: 8px; }
    svg { flex: none; overflow: visible; display: block; }
    :host-context([dir='rtl']) svg { transform: scaleX(-1); }
    .valeur { font-size: 12px; color: var(--text-muted); white-space: nowrap; font-variant-numeric: tabular-nums; }
    :host(.payee) .valeur { color: #2E7D4F; }
  `]
})
export class RouteComponent {
  readonly valeur = input(0);
  readonly payee = input(false);

  /** 0 to 100, whole. */
  readonly pourcent = computed(() => Math.round(Math.min(100, Math.max(0, Number(this.valeur()) || 0))));
  /** From the start of the route (18) to the island (140). */
  readonly bateauX = computed(() => +(18 + this.pourcent() * 1.22).toFixed(1));
}
