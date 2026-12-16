import { ChangeDetectionStrategy, Component } from '@angular/core';

/**
 * Separator of the connected pages: three engraved waves and a small boat
 * (docs/design/khademni-identite-freelance.html). Decorative; mirrored in Arabic, so the boat sails left.
 */
@Component({
  selector: 'kh-vague',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true' },
  template: `
    <svg viewBox="0 0 260 40" width="260" height="40" focusable="false">
      <path d="M10 24 Q40 16 70 24 T130 24 T190 24 T250 24" fill="none" stroke="#2340A8" stroke-width="2" stroke-linecap="round" opacity="0.7"/>
      <path d="M40 32 Q70 26 100 32 T160 32 T220 32" fill="none" stroke="#2340A8" stroke-width="1.5" stroke-linecap="round" opacity="0.4"/>
      <path d="M78 38 Q100 34 122 38 T166 38 T188 38" fill="none" stroke="#2340A8" stroke-width="1.2" stroke-linecap="round" opacity="0.22"/>
      <g class="bateau">
        <path d="M126.0 13.4 L134.6 3.4 L131.0 18.2 Z" fill="#F1ECE3" stroke="#0E1530" stroke-width="1.6"/>
        <path d="M131.8 18.6 L131.8 5.6 L142.2 18.6 Z" fill="#F1ECE3" stroke="#0E1530" stroke-width="1.6"/>
        <path d="M131.4 20 L131.4 5.0" stroke="#0E1530" stroke-width="1.5" stroke-linecap="round"/>
        <path d="M125.4 13.4 L135.0 2.6" stroke="#0E1530" stroke-width="1.2" stroke-linecap="round"/>
        <path d="M120.0 20.0 L144.0 20.0 L141.0 23.4 L122.4 23.4 Z" fill="#0E1530"/>
      </g>
    </svg>
  `,
  styles: [`
    :host { display: flex; justify-content: center; margin: 40px 0 8px; }
    svg { display: block; max-width: 100%; height: auto; }
    :host-context([dir='rtl']) svg { transform: scaleX(-1); }
    .bateau { transform-box: fill-box; transform-origin: 50% 100%; animation: kh-vague-roulis 7s ease-in-out infinite; }
    @keyframes kh-vague-roulis {
      0%, 100% { transform: rotate(-2deg); }
      50% { transform: rotate(2deg) translateY(1px); }
    }
    @media (prefers-reduced-motion: reduce) { .bateau { animation: none; } }
  `]
})
export class VagueComponent {}
