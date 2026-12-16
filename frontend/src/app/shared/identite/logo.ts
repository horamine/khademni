import { ChangeDetectionStrategy, Component, booleanAttribute, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { ThemeService } from '../../core/services/theme.service';

/**
 * Le logo « le voyage » : le mot khademni, la voile safran sur le bras du k (le départ)
 * et le soleil safran sur le i (l'arrivée). Toujours le fichier dessiné, jamais du texte ;
 * il ne s'inverse pas en arabe (le nom arabe خدمني s'affiche à côté, à part).
 */
@Component({
  selector: 'kh-logo',
  standalone: true,
  imports: [RouterLink, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { dir: 'ltr' },
  template: `
    @if (lien(); as route) {
      <a [routerLink]="route" class="kh-logo-lien"><img [src]="src()" [alt]="'KH.LOGO.ALT' | translate" [style.height]="taille()" /></a>
    } @else {
      <img [src]="src()" [alt]="'KH.LOGO.ALT' | translate" [style.height]="taille()" />
    }
  `,
  styles: `
    :host { display: inline-flex; align-items: center; line-height: 0; flex-shrink: 0; }
    a { display: inline-flex; border-radius: 6px; }
    img { display: block; width: auto; }
  `
})
export class LogoComponent {
  private readonly theme = inject(ThemeService);

  /** Version crème, pour les fonds encre. */
  readonly clair = input(false, { transform: booleanAttribute });
  /** Passe en crème quand le thème sombre est actif (fonds qui suivent le thème). */
  readonly selonTheme = input(false, { transform: booleanAttribute });
  /** Hauteur de l'image en pixels. */
  readonly hauteur = input(24);
  /** Route du lien ; null pour un logo sans lien (titre, carte). */
  readonly lien = input<string | null>('/accueil');

  /** Une page peut imposer sa taille (titres fluides) avec --kh-logo-taille. */
  readonly taille = computed(() => `var(--kh-logo-taille, ${this.hauteur()}px)`);

  readonly src = computed(() =>
    this.clair() || (this.selonTheme() && this.theme.theme() === 'dark')
      ? 'brand/khademni-logo-clair.svg'
      : 'brand/khademni-logo.svg'
  );
}
