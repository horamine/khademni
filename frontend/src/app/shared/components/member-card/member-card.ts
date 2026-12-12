import { ChangeDetectionStrategy, Component, ElementRef, inject, input } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';
import { LogoComponent } from '../logo/logo';
import { LocalizedPipe } from '../../pipes/localized.pipe';
import { TradeRef } from '../../../core/models/selection.model';

/**
 * Carte de membre (DESIGN.md, composant signature): engraving on top, name, métier,
 * city, promotion and member number. Founders have no métier nor promotion.
 */
@Component({
  selector: 'app-member-card',
  standalone: true,
  imports: [TranslateModule, LogoComponent, LocalizedPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="member-card" [class.tilted]="tilted()" [attr.aria-label]="'SELECTION.CARD.LABEL' | translate: { name: name() }">
      <img src="assets/illustrations/carte-membre.svg" width="380" height="150" alt="" />
      <div class="body">
        <app-logo [size]="15" [link]="false" />
        <div class="name" dir="auto">{{ name() }}</div>
        <div class="role">
          @if (trade()) { {{ trade() | localized:'name' }} } @else { {{ 'SELECTION.CARD.FOUNDER' | translate }} }
          @if (city()) { <span aria-hidden="true">,</span> {{ 'CITIES.' + city() | translate }} }
        </div>
        <div class="foot">
          <span class="k-hand promo">
            @if (promotion()) { {{ 'SELECTION.PROMOTION_NAME' | translate: { name: promotion() } }} }
            @else { {{ 'SELECTION.CARD.FOUNDERS' | translate }} }
          </span>
          <span class="number" dir="ltr">{{ 'SELECTION.CARD.NUMBER' | translate }} {{ number() }}</span>
        </div>
      </div>
    </article>
  `,
  styles: `
    :host { display: block; }
    .member-card {
      width: min(380px, 100%); border-radius: var(--radius-lg); overflow: hidden;
      background: var(--k-blanc); color: var(--k-encre);
      box-shadow: 0 30px 60px -30px rgba(14, 21, 48, 0.55);
      img { display: block; width: 100%; height: auto; }
      &.tilted { transform: rotate(-3deg); }
    }
    :host-context([dir="rtl"]) .member-card.tilted { transform: rotate(3deg); }
    .body { padding: 20px 24px 22px; }
    .name {
      margin-top: 12px; font-family: var(--font-display); font-weight: 700; font-size: 22px;
      letter-spacing: calc(-0.03em * var(--k-track)); overflow-wrap: anywhere;
    }
    .role { font-size: 14px; color: var(--k-texte-2); margin-top: 4px; }
    .foot {
      display: flex; justify-content: space-between; align-items: baseline; gap: 12px;
      margin-top: 16px; padding-top: 12px; border-top: 1.5px dashed var(--k-bordure);
    }
    .promo { font-size: 26px; color: var(--k-brun); line-height: 1; }
    :host-context([dir="rtl"]) .promo { font-size: 20px; }
    .number { font-size: 13px; color: var(--k-texte-2); white-space: nowrap; }
  `
})
export class MemberCardComponent {
  /** The card element, for the image export. */
  readonly element = inject(ElementRef<HTMLElement>);

  readonly name = input.required<string>();
  readonly number = input.required<string>();
  readonly trade = input<TradeRef | null | undefined>(null);
  /** Governorate code (CITIES.<CODE>). */
  readonly city = input<string | null | undefined>(null);
  readonly promotion = input<string | null | undefined>(null);
  readonly tilted = input(false);
}
