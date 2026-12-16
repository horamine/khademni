import { ChangeDetectionStrategy, Component } from '@angular/core';

/** Cut edge from ink to paper, with a small boat: the passage from the sea to « La traversée ». */
@Component({
  selector: 'kh-lisiere',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg viewBox="0 0 1440 120" preserveAspectRatio="none" focusable="false" aria-hidden="true">
      <path d="M0.0 0.0 L0.0 41.1 L80.0 36.2 L160.0 50.2 L240.0 34.0 L320.0 47.0 L400.0 42.2 L480.0 33.6 L560.0 46.2 L640.0 33.0 L720.0 44.1 L800.0 34.0 L880.0 34.5 L960.0 43.9 L1040.0 55.2 L1120.0 35.5 L1200.0 38.3 L1280.0 49.6 L1360.0 58.5 L1440.0 48.2 L1440.0 0.0 Z" fill="#0E1530"/>
      <path d="M0.0 69.26014715630043 L80 67 L160 63 L240 77 L320 60 L400 70 L480 78 L560 62 L640 71 L720 72 L800 61 L880 68 L960 74 L1040 69 L1120 75 L1200 63 L1280 65 L1360 62 L1440 70" fill="none" stroke="#2340A8" stroke-width="3" stroke-dasharray="26 14" stroke-linecap="round" opacity="0.8"/>
      <g class="bateau">
      <path d="M1170.0 87.0 L1184.4 70.4 L1178.4 95.0 Z" fill="#F1ECE3" stroke="#0E1530" stroke-width="1.6"/>
      <path d="M1179.6 95.6 L1179.6 74.0 L1197.0 95.6 Z" fill="#F1ECE3" stroke="#0E1530" stroke-width="1.6"/>
      <path d="M1179.0 98 L1179.0 73.0" stroke="#0E1530" stroke-width="1.5" stroke-linecap="round"/>
      <path d="M1169.0 87.0 L1185.0 69.0" stroke="#0E1530" stroke-width="1.2" stroke-linecap="round"/>
      <path d="M1160.0 98.0 L1200.0 98.0 L1195.0 103.6 L1164.0 103.6 Z" fill="#0E1530"/>
      </g>
      <path d="M292 96 L297.2 92.4 L300 96 L302.8 92.4 L308 96" fill="none" stroke="#0E1530" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>
      <path d="M324 84 L327.9 81.3 L330 84 L332.1 81.3 L336 84" fill="none" stroke="#0E1530" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>
    </svg>
  `,
  styleUrl: './gravure.scss',
  styles: [`
    :host { position: relative; inset: auto; height: 120px; }
    @media (max-width: 600px) { :host { height: 80px; } }
  `]
})
export class LisiereComponent {}
