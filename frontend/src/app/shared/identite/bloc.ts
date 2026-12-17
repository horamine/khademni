import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';
import { ThemeService } from '../../core/services/theme.service';
import { IconeComponent, IconeNom } from '../gravure/icone';

/**
 * A part of a connected page: a glass card whose header has its engraving in a small square, the title,
 * and its Arabic name next to it (« Mes missions · مهماتي »). `titre` and `titreAr` are translation keys;
 * the Arabic name is hidden in Arabic, where the title already says it. The part also marks its place on
 * the « fil du voyage » (the dotted line in the margin of the content). Actions go in [khBlocAction].
 */
@Component({
  selector: 'kh-bloc',
  standalone: true,
  imports: [TranslateModule, IconeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'kh-partie', '[class.kh-verre]': 'verre()', '[class.sans-verre]': '!verre()' },
  template: `
    <span class="kh-repere" aria-hidden="true"><kh-icone [nom]="icone()" [taille]="18" /></span>
    <div class="tete">
      <h2 class="titre">
        <span class="carre" aria-hidden="true"><kh-icone [nom]="icone()" [taille]="18" /></span>
        <span>{{ titre() | translate: titreParams() }}</span>
        @if (titreAr() && !arabe()) {
          &ngsp;<span class="ar" lang="ar" dir="rtl">{{ titreAr()! | translate }}</span>
        }
      </h2>
      <ng-content select="[khBlocAction]" />
    </div>
    <ng-content />
  `,
  styleUrl: './bloc.scss'
})
export class BlocComponent {
  private readonly theme = inject(ThemeService);
  readonly titre = input.required<string>();
  /** Values of the title (« Candidats pour « {{title}} » »). */
  readonly titreParams = input<Record<string, unknown> | undefined>(undefined);
  readonly titreAr = input<string | null>(null);
  readonly icone = input<IconeNom>('sail');
  /** A glass card (default), or a bare part laid on the page. */
  readonly verre = input(true);

  readonly arabe = computed(() => this.theme.lang() === 'ar');
}
