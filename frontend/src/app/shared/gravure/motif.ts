import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { IconeComponent } from './icone';

export type MotifNom = 'bateau' | 'phare' | 'ile';

/**
 * Small chapter motifs laid on the paper, next to a chapter title: the boat (« La traversée »),
 * the lighthouse (« Ils ont passé le phare ») and the island (« L'île »). Always decorative.
 * The ink is currentColor and the cut-outs --kh-icone-papier, so the lighthouse also sits on the sea.
 */
@Component({
  selector: 'kh-motif',
  standalone: true,
  imports: [IconeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true' },
  template: `
    @switch (nom()) {
      @case ('bateau') {
        <svg width="96" height="64" viewBox="0 0 96 64" focusable="false">
          <g class="bateau">
            <path d="M32.0 28.6 L52.2 5.4 L43.8 39.8 Z" class="papier" stroke-width="1.6"/>
            <path d="M45.4 40.6 L45.4 10.4 L69.8 40.6 Z" class="papier" stroke-width="1.6"/>
            <path d="M44.6 44 L44.6 9.0" class="trait" stroke-width="1.5" stroke-linecap="round"/>
            <path d="M30.6 28.6 L53.0 3.4" class="trait" stroke-width="1.2" stroke-linecap="round"/>
            <path d="M18.0 44.0 L74.0 44.0 L67.0 51.8 L23.6 51.8 Z" class="encre"/>
          </g>
          <path d="M4 58 Q24 50 46 57 T92 56" fill="none" stroke="#2340A8" stroke-width="3" stroke-linecap="round"/>
          <path d="M14 62 L40 62" class="trait" stroke-width="2" stroke-linecap="round" opacity="0.5"/>
        </svg>
      }
      @case ('phare') {
        <kh-icone nom="lighthouse" [taille]="44" />
      }
      @case ('ile') {
        <svg width="96" height="37" viewBox="920 160 520 200" focusable="false">
          <path d="M1089.1 300.0 L1084.8 321.7 L1074.0 342.5 L1061.0 359.7 L1042.2 371.9 L1021.0 378.4 L998.8 376.9 L977.5 371.6 L959.7 359.1 L943.4 341.7 L934.0 322.2 L930.7 300.0 L936.7 277.7 L943.4 257.9 L960.0 241.9 L977.4 229.8 L998.6 222.5 L1020.9 222.2 L1042.2 227.5 L1062.1 241.0 L1076.1 257.4 L1086.0 277.5 Z" fill="#E8A320"/>
          <path vector-effect="non-scaling-stroke" d="M1070.7 300.0 L1067.7 320.4 L1055.2 338.8 L1040.0 353.7 L1020.7 360.3 L999.4 360.5 L980.2 352.5 L964.3 340.1 L954.3 321.2 L950.7 300.0 L953.4 279.3 L962.4 262.0 L980.4 246.0 L999.4 241.6 L1020.9 238.5 L1039.7 247.6 L1055.6 261.3 L1067.6 279.6 Z" fill="none" stroke="#F6D07A" stroke-width="2.2" opacity="0.9"/>
          <path vector-effect="non-scaling-stroke" d="M1053.0 300.0 L1051.5 315.3 L1042.8 327.6 L1031.4 337.2 L1017.7 342.1 L1002.4 342.3 L988.4 337.7 L975.9 328.3 L970.2 314.7 L967.2 300.0 L968.2 284.8 L975.9 271.5 L987.6 261.5 L1002.5 256.1 L1017.6 256.3 L1031.9 262.3 L1043.2 272.0 L1050.6 285.4 Z" fill="none" stroke="#F6D07A" stroke-width="2.2" opacity="0.9"/>
          <path vector-effect="non-scaling-stroke" d="M1035.9 300.0 L1035.1 309.3 L1030.0 316.8 L1023.4 323.2 L1014.6 326.4 L1005.4 326.6 L997.0 322.6 L989.2 316.9 L985.4 309.2 L983.3 300.0 L985.0 290.8 L990.1 282.8 L997.0 277.3 L1005.5 274.3 L1014.7 274.0 L1023.7 277.1 L1030.4 282.6 L1035.2 291.1 Z" fill="none" stroke="#F6D07A" stroke-width="2.2" opacity="0.9"/>
          <path d="M1080.0 302.0 L1108.8 289.0 L1188.0 278.0 L1332.0 275.8 L1404.0 286.8 L1440.0 302.0 Z" fill="currentColor"/>
          <path vector-effect="non-scaling-stroke" d="M1231.2 278.0 L1297.2 278.0 L1297.2 234.0 L1231.2 234.0 Z" class="papier" stroke="currentColor" stroke-width="1.6"/>
          <path vector-effect="non-scaling-stroke" d="M1262.2 234.0 A18.5 18.5 0 0 1 1299.2 234.0 Z" class="papier" stroke="currentColor" stroke-width="1.6"/>
          <path d="M1243.1 278.0 L1243.1 257.8 A7.0 7.0 0 0 1 1257.2 257.8 L1257.2 278.0 Z" fill="#2340A8"/>
          <path d="M1276.1 250.7 L1288.0 250.7 L1288.0 260.4 L1276.1 260.4 Z" fill="#2340A8"/>
          <path vector-effect="non-scaling-stroke" d="M1368.0 284.6 Q1374.6 245.0 1365.8 209.8" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
          <path vector-effect="non-scaling-stroke" d="M1365.8 209.8 Q1347.2 198.8 1328.6 211.7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>
          <path vector-effect="non-scaling-stroke" d="M1365.8 209.8 Q1355.9 179.9 1346.0 190.9" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>
          <path vector-effect="non-scaling-stroke" d="M1365.8 209.8 Q1375.7 179.9 1385.6 190.9" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>
          <path vector-effect="non-scaling-stroke" d="M1365.8 209.8 Q1384.4 198.8 1403.0 211.7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>
          <path vector-effect="non-scaling-stroke" d="M1365.8 209.8 Q1384.4 198.8 1403.0 238.7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>
          <path d="M920 302 L1000 299 L1080 304 L1160 300 L1240 303 L1320 299 L1440 302 L1440 360 L920 360 Z" fill="#2340A8"/>
          <path d="M960 330 L1060 330 M1180 338 L1300 338" stroke="#F1ECE3" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linecap="round" opacity="0.55"/>
        </svg>
      }
    }
  `,
  styles: [`
    :host { display: inline-flex; flex: none; line-height: 0; color: var(--kh-motif-encre, #0E1530); }
    svg { display: block; overflow: hidden; }
    .encre { fill: currentColor; }
    .papier { fill: var(--kh-icone-papier, #F1ECE3); stroke: currentColor; }
    .trait { stroke: currentColor; }
    :host-context([dir='rtl']) svg { transform: scaleX(-1); }
    .bateau { transform-box: fill-box; transform-origin: 50% 100%; animation: kh-roulis 7s ease-in-out infinite; }
    @keyframes kh-roulis { 0%, 100% { transform: rotate(-2deg); } 50% { transform: rotate(2deg); } }
    @media (prefers-reduced-motion: reduce) { .bateau { animation: none; } }
  `]
})
export class MotifComponent {
  readonly nom = input.required<MotifNom>();
}
