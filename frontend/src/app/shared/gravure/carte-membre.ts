import { LogoComponent } from '../identite/logo';
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Membership } from '../../core/models/profile.model';
import { ThemeService } from '../../core/services/theme.service';
import { gravureId } from './gravure-id';

/** membre: the open card; candidat: greyed, « Ta carte t'attend »; visiteur: empty, « Ouvre ta carte ». */
export type CarteEtat = 'membre' | 'candidat' | 'visiteur';

/** KH-2026-0058 → « KH 2026 · 0058 », as printed on the card. */
export function carteNumero(memberNumber: string): string {
  const m = /^KH-(\d{4})-(\d+)$/.exec(memberNumber);
  return m ? `KH ${m[1]} · ${m[2]}` : memberNumber.replace(/-/g, ' ');
}

/**
 * The Khademni card, in the format of a bank card (1,586:1): ink with a small gravure, saffron chip,
 * number « KH 2026 · 0058 », NAME IN CAPITALS, métier, promotion, « Membre depuis déc. 2026 ».
 * One accessible image: its label reads the card; the face itself is hidden from screen readers.
 */
@Component({
  selector: 'kh-carte-membre',
  standalone: true,
  imports: [TranslateModule, LogoComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './carte-membre.html',
  styleUrl: './carte-membre.scss'
})
export class CarteMembreComponent {
  private readonly theme = inject(ThemeService);
  private readonly translate = inject(TranslateService);
  /** Re-reads the labels when the language changes. */
  private readonly langChange = toSignal(this.translate.onLangChange);

  readonly etat = input<CarteEtat>('visiteur');
  readonly membership = input<Membership | null>(null);
  /** Name of the holder, as written; the card shows it in capitals. */
  readonly nom = input('');

  readonly grain = gravureId('kh-grain-carte');

  readonly numero = computed(() => carteNumero(this.membership()?.memberNumber ?? ''));
  readonly promotion = computed(() => {
    this.langChange();
    const m = this.membership();
    if (m?.promotion) return this.translate.instant('CARTE.PROMOTION', { name: m.promotion.name });
    return m?.founder ? this.translate.instant('CARTE.FOUNDER') : '';
  });
  readonly metier = computed(() => {
    this.langChange();
    const t = this.membership()?.trade;
    if (!t) return this.membership()?.founder ? this.translate.instant('CARTE.FOUNDER') : '';
    return this.theme.lang() === 'ar' ? t.nameAr : t.nameFr;
  });
  /** « déc. 2026 » / « ديسمبر 2026 »: month and year of admission. */
  readonly depuis = computed(() => {
    const d = this.membership()?.admittedOn;
    if (!d) return '';
    return new Intl.DateTimeFormat(this.theme.locale(), { month: 'short', year: 'numeric' })
      .format(new Date(`${d}T12:00:00`));
  });

  readonly label = computed(() => {
    this.langChange();
    switch (this.etat()) {
      case 'membre':
        return this.translate.instant('CARTE.LABEL_MEMBER', {
          name: this.nom(), number: this.numero(), promotion: this.promotion() || this.metier(), date: this.depuis()
        });
      case 'candidat':
        return this.translate.instant('CARTE.LABEL_CANDIDATE');
      default:
        return this.translate.instant('CARTE.LABEL_VISITOR');
    }
  });
}
