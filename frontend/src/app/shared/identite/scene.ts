import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { BreakpointObserver } from '@angular/cdk/layout';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { map, switchMap } from 'rxjs';
import { gravureId } from '../gravure/gravure-id';

export type SceneType = 'fil' | 'freelance' | 'entreprise' | 'admin';

/** A stroke of the sea: one engraved line, from x1 to x2, at height y. */
export interface TraitMer { x1: number; x2: number; y: number; y2: number; largeur: number; }

/** Where the sun sits on the horizon, for each space. */
const SOLEIL: Record<SceneType, number> = { fil: 860, freelance: 980, entreprise: 760, admin: 700 };
const SEED: Record<SceneType, number> = { fil: 11, freelance: 23, entreprise: 37, admin: 41 };

/** Line of the horizon, in the 1200 × 380 drawing. */
export const HORIZON = 236;

/** Small deterministic generator: the same sea for the same space, at every visit. */
function aleatoire(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * The sea drawn with the line (docs/design/khademni-identite-*.html): rows of fine strokes under the
 * horizon, thinner and further apart going down; the gradient and the mask make them fade away.
 */
export function traitsDeMer(type: SceneType): TraitMer[] {
  const r = aleatoire(SEED[type]);
  const traits: TraitMer[] = [];
  let y = HORIZON + 6;
  let largeur = 2.2;
  while (y < 378) {
    let x = -40 + r() * 40;
    while (x < 1200) {
      const long = 50 + r() * 150;
      traits.push({ x1: Math.round(x), x2: Math.round(x + long), y, y2: +(y + (r() - 0.5) * 1.2).toFixed(1), largeur: +largeur.toFixed(2) });
      x += long + 14 + r() * 32;
    }
    y += 7 + Math.round((y - HORIZON) / 40);
    largeur = Math.max(1.1, largeur - 0.09);
  }
  return traits;
}

/**
 * Engraved scene at the top of each connected space: horizon in ink, sea of fine cobalt lines that fade
 * away, a sun of saffron rings with its glow, and the lighthouse, the boat or the island of the space.
 * The handwritten kicker (La traversée / Ta route / Ton port / Le phare) is drawn above the content
 * projected by the page. Decorative: the drawing is aria-hidden, the kicker is plain text.
 */
@Component({
  selector: 'kh-scene',
  standalone: true,
  imports: [TranslateModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[attr.data-type]': 'type()' },
  template: `
    <svg class="dessin" viewBox="0 0 1200 380" [attr.preserveAspectRatio]="cadrage()" focusable="false" aria-hidden="true">
      <defs>
        <radialGradient [attr.id]="ids.halo" [attr.cx]="soleil()" [attr.cy]="horizon" r="260" gradientUnits="userSpaceOnUse">
          <stop offset="0" stop-color="#E8A320" stop-opacity="0.38"/>
          <stop offset="1" stop-color="#E8A320" stop-opacity="0"/>
        </radialGradient>
        <linearGradient [attr.id]="ids.mer" x1="0" [attr.y1]="horizon" x2="0" y2="380" gradientUnits="userSpaceOnUse">
          <stop offset="0" stop-color="#2340A8" stop-opacity="0.95"/>
          <stop offset="1" stop-color="#2340A8" stop-opacity="0.15"/>
        </linearGradient>
        <linearGradient [attr.id]="ids.fondu" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#fff" stop-opacity="0"/>
          <stop offset="0.25" stop-color="#fff"/>
          <stop offset="1" stop-color="#fff"/>
        </linearGradient>
        <mask [attr.id]="ids.masque"><rect width="1200" height="380" [attr.fill]="url(ids.fondu)"/></mask>
      </defs>
      <g [attr.mask]="url(ids.masque)">
        <rect width="1200" [attr.height]="horizon" [attr.fill]="url(ids.halo)"/>
        @for (a of anneaux; track a.r) {
          <path class="soleil" [attr.d]="arc(a.r)" [attr.fill]="a.plein ? '#E8A320' : 'none'" stroke="#E8A320"
            [attr.stroke-width]="a.trait" [attr.opacity]="a.opacite"/>
        }
        @for (t of mer(); track $index) {
          <path class="mer" [attr.d]="'M' + t.x1 + ' ' + t.y + ' L' + t.x2 + ' ' + t.y2" [attr.stroke]="url(ids.mer)"
            [attr.stroke-width]="t.largeur" stroke-linecap="round"/>
        }
        <path [attr.d]="'M0 ' + horizon + ' L1200 ' + horizon" stroke="#0E1530" stroke-width="1.4" opacity="0.9"/>
        @switch (type()) {
        @case ('fil') {
          <path d="M1000.0 238.0 L1016.0 229.5 L1060.0 223.0 L1140.0 221.7 L1180.0 228.2 L1200.0 238.0 Z" fill="#0E1530"/>
          <path d="M1084.0 223.0 L1123.0 223.0 L1123.0 197.0 L1084.0 197.0 Z" fill="#F1ECE3" stroke="#0E1530" stroke-width="1.6"/>
          <path d="M1102.3 197.0 A10.9 10.9 0 0 1 1124.2 197.0 Z" fill="#F1ECE3" stroke="#0E1530" stroke-width="1.6"/>
          <path d="M1091.0 223.0 L1091.0 211.0 A4.2 4.2 0 0 1 1099.3 211.0 L1099.3 223.0 Z" fill="#2340A8"/>
          <path d="M1110.5 206.9 L1117.5 206.9 L1117.5 212.6 L1110.5 212.6 Z" fill="#2340A8"/>
          <path d="M1160.0 226.9 Q1163.9 203.5 1158.7 182.7" fill="none" stroke="#0E1530" stroke-width="2.2" stroke-linecap="round"/>
          <path d="M1158.7 182.7 Q1147.7 176.2 1136.7 183.8" fill="none" stroke="#0E1530" stroke-width="2.4" stroke-linecap="round"/>
          <path d="M1158.7 182.7 Q1152.8 165.0 1147.0 171.5" fill="none" stroke="#0E1530" stroke-width="2.4" stroke-linecap="round"/>
          <path d="M1158.7 182.7 Q1164.6 165.0 1170.4 171.5" fill="none" stroke="#0E1530" stroke-width="2.4" stroke-linecap="round"/>
          <path d="M1158.7 182.7 Q1169.7 176.2 1180.7 183.8" fill="none" stroke="#0E1530" stroke-width="2.4" stroke-linecap="round"/>
          <path d="M1158.7 182.7 Q1169.7 176.2 1180.7 199.8" fill="none" stroke="#0E1530" stroke-width="2.4" stroke-linecap="round"/>
          <path d="M560 316 Q780 320 920 286 Q1030 262 1070 246" fill="none" stroke="#E8A320" stroke-width="2" stroke-dasharray="1 9" stroke-linecap="round"/>
          <path d="M505.0 293.5 L526.6 268.6 L517.6 305.5 Z" fill="#F1ECE3" stroke="#0E1530" stroke-width="1.6"/>
          <path d="M519.4 306.4 L519.4 274.0 L545.5 306.4 Z" fill="#F1ECE3" stroke="#0E1530" stroke-width="1.6"/>
          <path d="M518.5 310 L518.5 272.5" stroke="#0E1530" stroke-width="1.5" stroke-linecap="round"/>
          <path d="M503.5 293.5 L527.5 266.5" stroke="#0E1530" stroke-width="1.2" stroke-linecap="round"/>
          <path d="M490.0 310.0 L550.0 310.0 L542.5 318.4 L496.0 318.4 Z" fill="#0E1530"/>
          <path d="M330.0 380.0 L372.0 306.0 L440.0 298.0 L486.0 316.0 L520.0 380.0 Z" fill="#0E1530"/>
          <path d="M430.6 228.8 L446.5 220.3" stroke="#E8A320" stroke-width="2.4" stroke-linecap="round"/>
          <path d="M409.4 228.8 L397.0 222.2" stroke="#E8A320" stroke-width="2.4" stroke-linecap="round"/>
          <path d="M431.9 232.7 L449.7 230.2" stroke="#E8A320" stroke-width="2.4" stroke-linecap="round"/>
          <path d="M408.1 232.7 L394.3 230.8" stroke="#E8A320" stroke-width="2.4" stroke-linecap="round"/>
          <path d="M431.7 236.9 L449.3 240.6" stroke="#E8A320" stroke-width="2.4" stroke-linecap="round"/>
          <path d="M408.3 236.9 L394.6 239.8" stroke="#E8A320" stroke-width="2.4" stroke-linecap="round"/>
          <path d="M409.0 304.0 L431.0 304.0 L427.2 240.0 L412.8 240.0 Z" fill="#F1ECE3" stroke="#0E1530" stroke-width="1.8"/>
          <path d="M410.1 286.1 L429.9 286.1 L428.9 277.7 L411.1 277.7 Z" fill="#0E1530"/>
          <path d="M411.4 264.3 L428.6 264.3 L427.6 255.9 L412.4 255.9 Z" fill="#0E1530"/>
          <path d="M409.6 240.0 L430.4 240.0" stroke="#0E1530" stroke-width="2.4" stroke-linecap="round"/>
          <path d="M414.0 240.0 L426.0 240.0 L426.0 229.0 L414.0 229.0 Z" fill="#E8A320" stroke="#0E1530" stroke-width="1.6"/>
          <path d="M412.4 229.0 L427.6 229.0 L420.0 221.0 Z" fill="#0E1530"/>
        }
        @case ('freelance') {
          <path d="M1000.0 238.0 L1016.0 229.5 L1060.0 223.0 L1140.0 221.7 L1180.0 228.2 L1200.0 238.0 Z" fill="#0E1530"/>
          <path d="M1084.0 223.0 L1123.0 223.0 L1123.0 197.0 L1084.0 197.0 Z" fill="#F1ECE3" stroke="#0E1530" stroke-width="1.6"/>
          <path d="M1102.3 197.0 A10.9 10.9 0 0 1 1124.2 197.0 Z" fill="#F1ECE3" stroke="#0E1530" stroke-width="1.6"/>
          <path d="M1091.0 223.0 L1091.0 211.0 A4.2 4.2 0 0 1 1099.3 211.0 L1099.3 223.0 Z" fill="#2340A8"/>
          <path d="M1110.5 206.9 L1117.5 206.9 L1117.5 212.6 L1110.5 212.6 Z" fill="#2340A8"/>
          <path d="M1160.0 226.9 Q1163.9 203.5 1158.7 182.7" fill="none" stroke="#0E1530" stroke-width="2.2" stroke-linecap="round"/>
          <path d="M1158.7 182.7 Q1147.7 176.2 1136.7 183.8" fill="none" stroke="#0E1530" stroke-width="2.4" stroke-linecap="round"/>
          <path d="M1158.7 182.7 Q1152.8 165.0 1147.0 171.5" fill="none" stroke="#0E1530" stroke-width="2.4" stroke-linecap="round"/>
          <path d="M1158.7 182.7 Q1164.6 165.0 1170.4 171.5" fill="none" stroke="#0E1530" stroke-width="2.4" stroke-linecap="round"/>
          <path d="M1158.7 182.7 Q1169.7 176.2 1180.7 183.8" fill="none" stroke="#0E1530" stroke-width="2.4" stroke-linecap="round"/>
          <path d="M1158.7 182.7 Q1169.7 176.2 1180.7 199.8" fill="none" stroke="#0E1530" stroke-width="2.4" stroke-linecap="round"/>
          <path d="M790 292 Q920 284 1020 246" fill="none" stroke="#E8A320" stroke-width="2" stroke-dasharray="1 9" stroke-linecap="round"/>
          <path d="M746.0 272.6 L766.2 249.4 L757.8 283.8 Z" fill="#F1ECE3" stroke="#0E1530" stroke-width="1.6"/>
          <path d="M759.4 284.6 L759.4 254.4 L783.8 284.6 Z" fill="#F1ECE3" stroke="#0E1530" stroke-width="1.6"/>
          <path d="M758.6 288 L758.6 253.0" stroke="#0E1530" stroke-width="1.5" stroke-linecap="round"/>
          <path d="M744.6 272.6 L767.0 247.4" stroke="#0E1530" stroke-width="1.2" stroke-linecap="round"/>
          <path d="M732.0 288.0 L788.0 288.0 L781.0 295.8 L737.6 295.8 Z" fill="#0E1530"/>
        }
        @case ('entreprise') {
          <path d="M820.0 238.0 L850.4 226.0 L934.0 216.0 L1086.0 214.0 L1162.0 224.0 L1200.0 238.0 Z" fill="#0E1530"/>
          <path d="M979.6 216.0 L1039.6 216.0 L1039.6 176.0 L979.6 176.0 Z" fill="#F1ECE3" stroke="#0E1530" stroke-width="1.6"/>
          <path d="M1007.8 176.0 A16.8 16.8 0 0 1 1041.4 176.0 Z" fill="#F1ECE3" stroke="#0E1530" stroke-width="1.6"/>
          <path d="M990.4 216.0 L990.4 197.6 A6.4 6.4 0 0 1 1003.2 197.6 L1003.2 216.0 Z" fill="#2340A8"/>
          <path d="M1020.4 191.2 L1031.2 191.2 L1031.2 200.0 L1020.4 200.0 Z" fill="#2340A8"/>
          <path d="M1124.0 222.0 Q1130.0 186.0 1122.0 154.0" fill="none" stroke="#0E1530" stroke-width="2.2" stroke-linecap="round"/>
          <path d="M1122.0 154.0 Q1105.1 144.0 1088.2 155.7" fill="none" stroke="#0E1530" stroke-width="2.4" stroke-linecap="round"/>
          <path d="M1122.0 154.0 Q1113.0 126.8 1104.0 136.8" fill="none" stroke="#0E1530" stroke-width="2.4" stroke-linecap="round"/>
          <path d="M1122.0 154.0 Q1131.0 126.8 1140.0 136.8" fill="none" stroke="#0E1530" stroke-width="2.4" stroke-linecap="round"/>
          <path d="M1122.0 154.0 Q1138.9 144.0 1155.8 155.7" fill="none" stroke="#0E1530" stroke-width="2.4" stroke-linecap="round"/>
          <path d="M1122.0 154.0 Q1138.9 144.0 1155.8 180.3" fill="none" stroke="#0E1530" stroke-width="2.4" stroke-linecap="round"/>
          <path d="M707.0 277.7 L725.7 256.1 L717.9 288.1 Z" fill="#F1ECE3" stroke="#0E1530" stroke-width="1.6"/>
          <path d="M719.5 288.9 L719.5 260.8 L742.1 288.9 Z" fill="#F1ECE3" stroke="#0E1530" stroke-width="1.6"/>
          <path d="M718.7 292 L718.7 259.5" stroke="#0E1530" stroke-width="1.5" stroke-linecap="round"/>
          <path d="M705.7 277.7 L726.5 254.3" stroke="#0E1530" stroke-width="1.2" stroke-linecap="round"/>
          <path d="M694.0 292.0 L746.0 292.0 L739.5 299.3 L699.2 299.3 Z" fill="#0E1530"/>
          <path d="M582.0 313.2 L593.5 299.9 L588.7 319.6 Z" fill="#F1ECE3" stroke="#0E1530" stroke-width="1.6"/>
          <path d="M589.7 320.1 L589.7 302.8 L603.6 320.1 Z" fill="#F1ECE3" stroke="#0E1530" stroke-width="1.6"/>
          <path d="M589.2 322 L589.2 302.0" stroke="#0E1530" stroke-width="1.5" stroke-linecap="round"/>
          <path d="M581.2 313.2 L594.0 298.8" stroke="#0E1530" stroke-width="1.2" stroke-linecap="round"/>
          <path d="M574.0 322.0 L606.0 322.0 L602.0 326.5 L577.2 326.5 Z" fill="#0E1530"/>
        }
        @case ('admin') {
          <path d="M1000.0 238.0 L1016.0 229.5 L1060.0 223.0 L1140.0 221.7 L1180.0 228.2 L1200.0 238.0 Z" fill="#0E1530"/>
          <path d="M1084.0 223.0 L1123.0 223.0 L1123.0 197.0 L1084.0 197.0 Z" fill="#F1ECE3" stroke="#0E1530" stroke-width="1.6"/>
          <path d="M1102.3 197.0 A10.9 10.9 0 0 1 1124.2 197.0 Z" fill="#F1ECE3" stroke="#0E1530" stroke-width="1.6"/>
          <path d="M1091.0 223.0 L1091.0 211.0 A4.2 4.2 0 0 1 1099.3 211.0 L1099.3 223.0 Z" fill="#2340A8"/>
          <path d="M1110.5 206.9 L1117.5 206.9 L1117.5 212.6 L1110.5 212.6 Z" fill="#2340A8"/>
          <path d="M1160.0 226.9 Q1163.9 203.5 1158.7 182.7" fill="none" stroke="#0E1530" stroke-width="2.2" stroke-linecap="round"/>
          <path d="M1158.7 182.7 Q1147.7 176.2 1136.7 183.8" fill="none" stroke="#0E1530" stroke-width="2.4" stroke-linecap="round"/>
          <path d="M1158.7 182.7 Q1152.8 165.0 1147.0 171.5" fill="none" stroke="#0E1530" stroke-width="2.4" stroke-linecap="round"/>
          <path d="M1158.7 182.7 Q1164.6 165.0 1170.4 171.5" fill="none" stroke="#0E1530" stroke-width="2.4" stroke-linecap="round"/>
          <path d="M1158.7 182.7 Q1169.7 176.2 1180.7 183.8" fill="none" stroke="#0E1530" stroke-width="2.4" stroke-linecap="round"/>
          <path d="M1158.7 182.7 Q1169.7 176.2 1180.7 199.8" fill="none" stroke="#0E1530" stroke-width="2.4" stroke-linecap="round"/>
          <path d="M430.0 380.0 L500.0 290.0 L600.0 280.0 L670.0 306.0 L720.0 380.0 Z" fill="#0E1530"/>
          <path d="M598.8 192.2 L619.4 181.2" stroke="#E8A320" stroke-width="3.1" stroke-linecap="round"/>
          <path d="M571.2 192.2 L555.2 183.7" stroke="#E8A320" stroke-width="3.1" stroke-linecap="round"/>
          <path d="M600.4 197.3 L623.6 194.1" stroke="#E8A320" stroke-width="3.1" stroke-linecap="round"/>
          <path d="M569.6 197.3 L551.5 194.8" stroke="#E8A320" stroke-width="3.1" stroke-linecap="round"/>
          <path d="M600.3 202.8 L623.1 207.6" stroke="#E8A320" stroke-width="3.1" stroke-linecap="round"/>
          <path d="M569.7 202.8 L551.9 206.5" stroke="#E8A320" stroke-width="3.1" stroke-linecap="round"/>
          <path d="M570.7 290.0 L599.3 290.0 L594.4 206.8 L575.6 206.8 Z" fill="#F1ECE3" stroke="#0E1530" stroke-width="1.8"/>
          <path d="M572.1 266.7 L597.9 266.7 L596.6 255.8 L573.4 255.8 Z" fill="#0E1530"/>
          <path d="M573.8 238.4 L596.2 238.4 L594.9 227.5 L575.1 227.5 Z" fill="#0E1530"/>
          <path d="M571.5 206.8 L598.5 206.8" stroke="#0E1530" stroke-width="2.4" stroke-linecap="round"/>
          <path d="M577.2 206.8 L592.8 206.8 L592.8 192.5 L577.2 192.5 Z" fill="#E8A320" stroke="#0E1530" stroke-width="1.6"/>
          <path d="M575.1 192.5 L594.9 192.5 L585.0 182.1 Z" fill="#0E1530"/>
          <path d="M620 222 L967 67" stroke="#E8A320" stroke-width="1" opacity="0.35"/>
          <path d="M620 222 L994 156" stroke="#E8A320" stroke-width="1" opacity="0.35"/>
          <path d="M620 222 L998 262" stroke="#E8A320" stroke-width="1" opacity="0.35"/>
        }
        }
      </g>
    </svg>
    <div class="texte">
      <div class="surtitre" dir="auto">{{ surtitre() }}</div>
      <ng-content />
    </div>
  `,
  styleUrl: './scene.scss'
})
export class SceneComponent {
  readonly type = input<SceneType>('fil');

  /** The kicker follows the language even when switched on the page (the scene is OnPush). */
  private readonly translate = inject(TranslateService);
  readonly surtitre = toSignal(toObservable(this.type).pipe(
    switchMap(t => this.translate.stream('KH.SCENE.' + t.toUpperCase()))), { initialValue: '' });

  readonly horizon = HORIZON;
  readonly ids = {
    halo: gravureId('kh-halo'), mer: gravureId('kh-mer'), fondu: gravureId('kh-fondu'), masque: gravureId('kh-masque')
  };
  readonly anneaux = [
    { r: 86, trait: 2.4, opacite: 1, plein: false },
    { r: 64, trait: 1.6, opacite: 0.88, plein: false },
    { r: 44, trait: 1.6, opacite: 0.76, plein: false },
    { r: 24, trait: 1.6, opacite: 0.64, plein: true }
  ];

  readonly soleil = computed(() => SOLEIL[this.type()]);
  readonly mer = computed(() => traitsDeMer(this.type()));

  /** On a phone the scene is cropped on the island side, so the destination stays in view. */
  private readonly etroit = toSignal(
    inject(BreakpointObserver).observe('(max-width: 899.98px)').pipe(map(s => s.matches)), { initialValue: false });
  readonly cadrage = computed(() => (this.etroit() ? 'xMaxYMax slice' : 'xMidYMax slice'));

  arc(r: number): string {
    const cx = this.soleil();
    return `M${cx - r} ${HORIZON} A${r} ${r} 0 0 1 ${cx + r} ${HORIZON}`;
  }

  url(id: string): string {
    return `url(#${id})`;
  }
}
