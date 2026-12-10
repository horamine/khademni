import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

/**
 * Le logo « khademni. » : Unbounded 800, lettres serrées, point final en safran.
 * Reste en caractères latins dans les deux langues (le nom arabe خدمني s'affiche à part).
 */
@Component({
  selector: 'app-logo',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (link()) {
      <a routerLink="/" class="k-wordmark" [style.font-size.px]="size()" aria-label="Khademni" lang="fr"
        >khademni<span class="k-dot">.</span></a>
    } @else {
      <span class="k-wordmark" [style.font-size.px]="size()" lang="fr">khademni<span class="k-dot">.</span></span>
    }
  `,
  styles: `
    :host { display: inline-flex; align-items: center; line-height: 1; }
    a { text-decoration: none; color: inherit; }
    a:hover { color: inherit; }
  `
})
export class LogoComponent {
  /** Taille du mot en pixels. */
  readonly size = input(24);
  /** Lien vers l'accueil (par défaut) ou simple texte. */
  readonly link = input(true);
}
