import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { NotifyService } from '../../../core/services/notify.service';
import { ThemeService } from '../../../core/services/theme.service';
import { Membership } from '../../../core/models/profile.model';
import { cardFileName, downloadBlob, memberCardPng } from './member-card-image';

/** « Télécharger ma carte » : the member card as a PNG image to post on LinkedIn. */
@Component({
  selector: 'app-member-card-download',
  standalone: true,
  imports: [MatIconModule, TranslateModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button type="button" class="k-btn k-btn-outline k-btn-sm" (click)="download()" [disabled]="busy()">
      <mat-icon aria-hidden="true">download</mat-icon>{{ 'SELECTION.CARD.DOWNLOAD' | translate }}
    </button>
  `
})
export class MemberCardDownloadComponent {
  private readonly translate = inject(TranslateService);
  private readonly theme = inject(ThemeService);
  private readonly notify = inject(NotifyService);

  readonly name = input.required<string>();
  readonly membership = input.required<Membership>();
  readonly city = input<string | null | undefined>(null);
  readonly busy = signal(false);

  async download(): Promise<void> {
    const m = this.membership();
    const ar = this.theme.lang() === 'ar';
    const t = (key: string, params?: object) => this.translate.instant(key, params) as string;
    const trade = m.trade ? (ar ? m.trade.nameAr : m.trade.nameFr) : t('SELECTION.CARD.FOUNDER');
    const role = this.city() ? `${trade}${ar ? '، ' : ', '}${t('CITIES.' + this.city())}` : trade;
    this.busy.set(true);
    try {
      const blob = await memberCardPng({
        name: this.name(),
        role,
        promotion: m.promotion ? t('SELECTION.PROMOTION_NAME', { name: m.promotion.name }) : t('SELECTION.CARD.FOUNDERS'),
        number: `N° ${m.memberNumber}`,
        tagline: t('SELECTION.CARD.TAGLINE'),
        rtl: ar
      });
      downloadBlob(blob, cardFileName(m.memberNumber));
    } catch {
      this.notify.error('SELECTION.CARD.DOWNLOAD_ERROR');
    } finally {
      this.busy.set(false);
    }
  }
}
