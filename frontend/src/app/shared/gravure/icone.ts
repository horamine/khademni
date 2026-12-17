import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export type IconeNom =
  | 'search' | 'message' | 'bell' | 'sail' | 'island' | 'heart' | 'comment'
  | 'lighthouse' | 'card' | 'shield' | 'seal' | 'plus' | 'people' | 'gear' | 'arrow' | 'heart-line';

/** Icons that point somewhere (a speech bubble's tail): mirrored in Arabic. */
const MIRRORED: ReadonlySet<IconeNom> = new Set(['message', 'comment', 'arrow']);

/**
 * Engraved icons, with the same line as the gravures (docs/design/khademni-plateforme-recit.html):
 * cut edges, solid ink, a saffron accent. The ink is currentColor; --kh-icone-accent (saffron),
 * --kh-icone-papier (the paper cut out of the ink) and --kh-icone-bleu (the island's door) can be set
 * by the parent. Decorative by default (the button or link says what it does); give `label` for an
 * icon that stands alone.
 */
@Component({
  selector: 'kh-icone',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.data-nom]': 'nom()',
    '[class.k-flip-rtl]': 'mirrored()',
    '[style.width.px]': 'taille()',
    '[style.height.px]': 'taille()'
  },
  template: `
    <svg viewBox="0 0 24 24" focusable="false" [attr.width]="taille()" [attr.height]="taille()"
      [attr.aria-hidden]="label() ? null : 'true'" [attr.role]="label() ? 'img' : null" [attr.aria-label]="label()">
      @switch (nom()) {
        @case ('search') {
          <path d="M17.4 10.5 L16.2 13.2 L14.8 15.8 L12.0 16.8 L9.0 17.0 L6.4 15.5 L4.6 13.3 L3.8 10.5 L4.3 7.6 L6.4 5.5 L9.1 4.4 L12.0 4.2 L14.6 5.1 L16.5 7.6 Z" fill="none" class="trait" stroke-width="2.6"/>
          <path d="M15.4 15.6 L21 21.2" class="trait" stroke-width="3.2" stroke-linecap="round"/>
          <path d="M7.6 8.6 L9.6 7" class="trait-accent" stroke-width="2" stroke-linecap="round"/>
        }
        @case ('message') {
          <path d="M3.2 4.6 L20.8 4.2 L21.0 15.6 L10.0 15.8 L5.2 20.0 L5.6 15.8 L3.0 15.4 Z" class="encre"/>
          <path d="M6.6 8.4 L17 8.2 M6.6 11.6 L13.4 11.5" class="trait-papier" stroke-width="1.6" stroke-linecap="round"/>
        }
        @case ('bell') {
          <path d="M12.0 3.0 L17.2 6.4 L17.6 13.6 L20.2 17.2 L3.8 17.2 L6.4 13.6 L6.8 6.4 Z" class="encre"/>
          <path d="M9.2 9 L11 7.6" class="trait-papier" stroke-width="1.5" stroke-linecap="round"/>
          <circle cx="12" cy="19.8" r="2.1" class="accent"/>
        }
        @case ('sail') {
          <path d="M12.4 3.0 L12.4 15.0 L20.4 15.0 Z" class="papier trait" stroke-width="1.6" stroke-linejoin="round"/>
          <path d="M11.0 5.0 L11.0 15.0 L5.6 15.0 Z" class="accent trait" stroke-width="1.4" stroke-linejoin="round"/>
          <path d="M3.0 16.6 L21.0 16.6 L18.6 20.6 L5.4 20.6 Z" class="encre"/>
        }
        @case ('island') {
          <path d="M2.0 20.5 L4.5 17.4 L12.0 16.4 L19.6 17.2 L22.0 20.5 Z" class="encre"/>
          <path d="M6.0 16.8 L14.0 16.8 L14.0 10.0 L6.0 10.0 Z" class="papier trait" stroke-width="1.4"/>
          <path d="M11 10 A2.4 2.4 0 0 1 15.8 10 Z" class="papier trait" stroke-width="1.4"/>
          <path d="M7.8 16.8 L7.8 13.4 A1.2 1.2 0 0 1 10.2 13.4 L10.2 16.8 Z" class="bleu"/>
          <circle cx="18.6" cy="5.6" r="2.6" class="accent"/>
        }
        @case ('heart') {
          <path d="M12 20.4 L4.2 12.6 C1.8 10 3.2 5 7.4 5 C9.6 5 11 6.6 12 8 C13 6.6 14.4 5 16.6 5 C20.8 5 22.2 10 19.8 12.6 Z" class="encre"/>
          <path d="M6.4 8.6 L8 7.6" class="trait-accent" stroke-width="1.7" stroke-linecap="round"/>
        }
        @case ('comment') {
          <path d="M3.4 5.0 L20.6 4.6 L20.8 15.4 L9.6 15.6 L5.0 19.6 L5.4 15.6 L3.2 15.2 Z" fill="none" class="trait" stroke-width="2.2" stroke-linejoin="round"/>
          <path d="M7.4 10.2 L16.6 10" class="trait-accent" stroke-width="2" stroke-linecap="round"/>
        }
        @case ('lighthouse') {
          <path d="M8.6 21.0 L15.4 21.0 L14.2 8.0 L9.8 8.0 Z" class="papier trait" stroke-width="1.5"/>
          <path d="M9.0 17.0 L15.0 17.0 L14.7 14.6 L9.3 14.6 Z" class="encre"/>
          <path d="M9.6 8.0 L14.4 8.0 L14.4 4.6 L9.6 4.6 Z" class="accent trait" stroke-width="1.4"/>
          <path d="M9.0 4.6 L15.0 4.6 L12.0 1.8 Z" class="encre"/>
          <path d="M16.2 5.6 L21.4 4 M16.2 7.2 L21.4 8.6" class="trait-accent" stroke-width="1.6" stroke-linecap="round"/>
        }
        @case ('card') {
          <path d="M2.4 5.4 L21.6 5.0 L21.8 18.8 L2.6 19.0 Z" class="encre"/>
          <path d="M5.0 9.0 L9.2 9.0 L9.2 12.4 L5.0 12.4 Z" class="accent"/>
          <path d="M5.2 15.8 L13.6 15.6" class="trait-papier" stroke-width="1.6" stroke-linecap="round"/>
          <path d="M19.5 10.2 L19.2 11.4 L18.0 12.3 L16.7 12.4 L15.6 11.4 L15.2 10.2 L15.7 9.0 L16.7 8.0 L18.1 8.0 L19.2 9.0 Z" class="accent"/>
        }
        @case ('shield') {
          <path d="M12.0 2.6 L19.8 5.4 L19.2 13.0 L12.0 21.2 L4.8 13.0 L4.2 5.4 Z" class="encre"/>
          <path d="M8.4 11.8 L11 14.4 L15.8 8.8" fill="none" class="trait-accent" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
        }
        @case ('seal') {
          <path d="M18.7 10.0 L18.1 12.8 L16.7 14.8 L14.9 16.2 L12.0 17.0 L9.3 16.5 L7.3 15.2 L5.9 12.6 L5.5 10.0 L5.6 7.2 L7.1 5.3 L9.4 3.1 L12.0 2.9 L14.6 3.4 L16.8 4.9 L18.5 7.3 Z" class="encre"/>
          <path d="M16.2 10.0 L15.5 12.2 L14.0 13.6 L12.0 14.0 L9.9 13.7 L8.5 12.1 L7.7 10.0 L8.3 8.0 L10.0 6.5 L12.0 5.6 L14.1 6.3 L15.6 7.8 Z" fill="none" class="trait-accent" stroke-width="1.6"/>
          <path d="M8.0 15.0 L10.4 15.8 L9.4 21.6 L7.4 20.0 Z" class="encre"/>
          <path d="M16.0 15.0 L13.6 15.8 L14.6 21.6 L16.6 20.0 Z" class="encre"/>
        }
        @case ('people') {
          <path d="M9.0 3.4 L11.6 4.4 L12.6 7.2 L11.6 10.0 L9.0 11.0 L6.4 10.0 L5.4 7.2 L6.4 4.4 Z" class="encre"/>
          <path d="M2.4 20.6 L3.4 16.0 L6.2 13.4 L11.8 13.4 L14.6 16.0 L15.6 20.6 Z" class="encre"/>
          <path d="M15.2 4.2 L17.6 5.0 L18.6 7.4 L17.6 9.8 L15.2 10.6" fill="none" class="trait-accent" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M17.4 13.6 L19.8 14.6 L21.4 17.0 L21.8 20.4" fill="none" class="trait-accent" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M7.4 6.4 L8.8 5.4" class="trait-papier" stroke-width="1.3" stroke-linecap="round"/>
        }
        @case ('gear') {
          <path d="M18.8 9.1 L22.0 10.1 L22.0 13.9 L18.8 14.9 L20.4 17.7 L17.7 20.4 L14.8 18.9 L13.9 22.0 L10.1 22.0 L9.1 18.8 L6.3 20.4 L3.6 17.7 L5.1 14.8 L2.0 13.9 L2.0 10.1 L5.2 9.1 L3.6 6.3 L6.3 3.6 L9.2 5.1 L10.1 2.0 L13.9 2.0 L14.9 5.2 L17.7 3.6 L20.4 6.3 Z" class="encre"/>
          <path d="M15.2 12.0 L14.4 14.2 L12.2 15.2 L10.0 14.6 L8.8 12.4 L9.4 10.0 L11.6 8.8 L13.8 9.2 Z" class="papier"/>
          <path d="M13.4 12.0 L12.9 13.1 L12.0 13.4 L10.9 12.9 L10.6 12.0 L11.1 10.9 L12.0 10.6 L12.9 11.1 Z" class="accent"/>
        }
        @case ('plus') {
          <path d="M20.8 12.0 L20.0 15.9 L17.7 18.7 L13.9 21.1 L10.0 20.5 L6.1 19.0 L3.6 15.9 L2.9 12.0 L3.8 8.0 L6.4 4.8 L10.0 3.6 L14.1 3.1 L17.5 5.3 L20.4 8.1 Z" fill="none" class="trait" stroke-width="2"/>
          <path d="M12 7.6 L12 16.4 M7.6 12 L16.4 12" class="trait" stroke-width="2.4" stroke-linecap="round"/>
        }
        @case ('arrow') {
          <!-- Points forward (right; left in Arabic, mirrored like the speech bubbles) -->
          <path d="M3.6 12.2 L18.4 11.8" class="trait" stroke-width="2.4" stroke-linecap="round"/>
          <path d="M12.8 5.6 L19.6 11.9 L12.6 18.4" fill="none" class="trait" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M5.4 15.6 L9 15.5" class="trait-accent" stroke-width="1.8" stroke-linecap="round"/>
        }
        @case ('heart-line') {
          <!-- The heart not yet given: the same outline, empty -->
          <path d="M12 20.4 L4.2 12.6 C1.8 10 3.2 5 7.4 5 C9.6 5 11 6.6 12 8 C13 6.6 14.4 5 16.6 5 C20.8 5 22.2 10 19.8 12.6 Z" fill="none" class="trait" stroke-width="2" stroke-linejoin="round"/>
          <path d="M6.4 8.6 L8 7.6" class="trait-accent" stroke-width="1.7" stroke-linecap="round"/>
        }
      }
    </svg>
  `,
  styles: [`
    :host { display: inline-flex; flex: none; line-height: 0; vertical-align: middle; }
    svg { display: block; overflow: visible; }
    .encre { fill: currentColor; }
    .papier { fill: var(--kh-icone-papier, #F1ECE3); }
    .accent { fill: var(--kh-icone-accent, #E8A320); }
    .bleu { fill: var(--kh-icone-bleu, #2340A8); }
    .trait { stroke: currentColor; }
    .trait-accent { stroke: var(--kh-icone-accent, #E8A320); }
    .trait-papier { stroke: var(--kh-icone-papier, #F1ECE3); }
  `]
})
export class IconeComponent {
  readonly nom = input.required<IconeNom>();
  /** Size in pixels. */
  readonly taille = input(20);
  /** Accessible name, for an icon without text next to it. */
  readonly label = input<string | null>(null);

  readonly mirrored = computed(() => MIRRORED.has(this.nom()));
}
