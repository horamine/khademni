import {
  AfterViewInit, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, computed, inject, input, signal, viewChild
} from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';
import { ThemeService } from '../../core/services/theme.service';
import { IconeComponent, IconeNom } from '../gravure/icone';

let suivant = 0;

/**
 * A row of cards that scrolls sideways (docs/design/khademni-identite-accueil.html): the handwritten
 * kicker, the title with its Arabic name, « Tout voir » in [khCarrouselAction], Précédent / Suivant,
 * and dots when `points` is set. The cards are the children given to it; each snaps to the start.
 * In Arabic the row runs from the right and the buttons follow it. Like <kh-bloc>, it marks its place
 * on the « fil du voyage ».
 */
@Component({
  selector: 'kh-carrousel',
  standalone: true,
  imports: [TranslateModule, IconeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'kh-partie' },
  template: `
    <section [attr.aria-roledescription]="'KH.CARROUSEL.ROLE' | translate" [attr.aria-labelledby]="idTitre">
      <span class="kh-repere" aria-hidden="true"><kh-icone [nom]="icone()" [taille]="18" /></span>
      <div class="tete">
        <div class="titres">
          @if (kicker()) {
            <div class="kicker">{{ kicker()! | translate: kickerParams() }}</div>
          }
          <h2 class="titre" [id]="idTitre">
            {{ titre() | translate }}
            @if (titreAr() && !arabe()) {
              &ngsp;<span class="ar" lang="ar" dir="rtl">{{ titreAr()! | translate }}</span>
            }
          </h2>
          @if (sousTitre()) {
            <p class="sous-titre">{{ sousTitre()! | translate }}</p>
          }
        </div>
        <div class="actions">
          <ng-content select="[khCarrouselAction]" />
          @if (defile()) {
            <div class="fleches">
              <button type="button" class="fleche precedent" [attr.aria-controls]="idPiste"
                [attr.aria-label]="'KH.CARROUSEL.PRECEDENT' | translate" [disabled]="auDebut()" (click)="avancer(-1)">
                <kh-icone nom="arrow" [taille]="16" />
              </button>
              <button type="button" class="fleche" [attr.aria-controls]="idPiste"
                [attr.aria-label]="'KH.CARROUSEL.SUIVANT' | translate" [disabled]="aLaFin()" (click)="avancer(1)">
                <kh-icone nom="arrow" [taille]="16" />
              </button>
            </div>
          }
        </div>
      </div>
      <div class="piste" #piste [id]="idPiste" (scroll)="mesurer()">
        <ng-content />
      </div>
      @if (points() && nombre() > 1) {
        <div class="points">
          @for (i of indices(); track i) {
            <button type="button" class="point" [class.actif]="i === actif()"
              [attr.aria-current]="i === actif() ? 'true' : null" [attr.aria-controls]="idPiste"
              [attr.aria-label]="'KH.CARROUSEL.ALLER' | translate: { n: i + 1, total: nombre() }"
              (click)="aller(i)"></button>
          }
        </div>
      }
    </section>
  `,
  styleUrl: './carrousel.scss'
})
export class CarrouselComponent implements AfterViewInit {
  private readonly theme = inject(ThemeService);
  private readonly destroyRef = inject(DestroyRef);

  /** Translation keys. */
  readonly titre = input.required<string>();
  readonly titreAr = input<string | null>(null);
  readonly kicker = input<string | null>(null);
  readonly kickerParams = input<Record<string, unknown> | undefined>(undefined);
  /** A sentence under the title. */
  readonly sousTitre = input<string | null>(null);
  readonly icone = input<IconeNom>('sail');
  /** One dot per card under the row (for a few wide cards, like « À la une »). */
  readonly points = input(false);

  readonly idTitre = `kh-carrousel-${++suivant}`;
  readonly idPiste = `${this.idTitre}-piste`;

  private readonly piste = viewChild.required<ElementRef<HTMLElement>>('piste');

  readonly arabe = computed(() => this.theme.lang() === 'ar');
  readonly nombre = signal(0);
  readonly actif = signal(0);
  readonly auDebut = signal(true);
  readonly aLaFin = signal(true);
  /** The buttons show only when the cards do not all fit. */
  readonly defile = computed(() => !(this.auDebut() && this.aLaFin()));
  readonly indices = computed(() => Array.from({ length: this.nombre() }, (_, i) => i));

  ngAfterViewInit(): void {
    const el = this.piste().nativeElement;
    this.mesurer();
    // Cards come after the data: count them again when they change, and when the row is resized
    const enfants = new MutationObserver(() => this.mesurer());
    enfants.observe(el, { childList: true });
    const taille = typeof ResizeObserver === 'function' ? new ResizeObserver(() => this.mesurer()) : null;
    taille?.observe(el);
    this.destroyRef.onDestroy(() => {
      enfants.disconnect();
      taille?.disconnect();
    });
  }

  /** One card forward (1) or back (-1), in the reading direction. */
  avancer(sens: 1 | -1): void {
    const el = this.piste().nativeElement;
    this.defiler(el, sens * this.pas(el), 'par');
  }

  aller(index: number): void {
    const el = this.piste().nativeElement;
    this.defiler(el, index * this.pas(el), 'vers');
  }

  mesurer(): void {
    const el = this.piste().nativeElement;
    const cartes = this.cartes(el);
    // In Arabic scrollLeft goes from 0 down to negative values: the distance from the start is its size
    const position = Math.abs(el.scrollLeft);
    const reste = el.scrollWidth - el.clientWidth - position;
    this.nombre.set(cartes.length);
    this.auDebut.set(position <= 2);
    this.aLaFin.set(reste <= 2);
    const pas = this.pas(el);
    const actif = reste <= 2 ? cartes.length - 1 : pas > 0 ? Math.round(position / pas) : 0;
    this.actif.set(Math.max(0, Math.min(actif, cartes.length - 1)));
  }

  private cartes(el: HTMLElement): HTMLElement[] {
    return Array.from(el.children).filter((c): c is HTMLElement => c instanceof HTMLElement);
  }

  /** A card and the gap after it. */
  private pas(el: HTMLElement): number {
    const [premiere] = this.cartes(el);
    if (!premiere) {
      return 0;
    }
    const ecart = parseFloat(getComputedStyle(el).columnGap) || 0;
    return premiere.getBoundingClientRect().width + ecart;
  }

  private defiler(el: HTMLElement, distance: number, mode: 'par' | 'vers'): void {
    const rtl = getComputedStyle(el).direction === 'rtl';
    const left = rtl ? -distance : distance;
    const calme = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const behavior: ScrollBehavior = calme ? 'auto' : 'smooth';
    if (mode === 'par') {
      el.scrollBy({ left, behavior });
    } else {
      el.scrollTo({ left, behavior });
    }
  }
}
