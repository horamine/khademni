import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { PhareWord } from './phare';

/**
 * The word of the lighthouse: the engraving of the lighthouse, captioned by hand with
 * one sentence (the only handwritten text of the page), and the button of the next step.
 */
@Component({
  selector: 'app-phare-word',
  standalone: true,
  imports: [RouterLink, TranslateModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let w = word();
    <aside class="phare" [attr.data-phare]="w.stage" [attr.aria-label]="'ESCALES.PHARE.LABEL' | translate">
      <img class="phare-art" src="assets/illustrations/etape-2-standard.svg" width="320" height="280" alt="" />
      <div class="phare-text">
        <p class="k-hand phare-sentence" data-phare-sentence>{{ w.sentence | translate }}</p>
        <a class="k-btn k-btn-primary k-btn-sm" [routerLink]="w.action.route" data-phare-action>{{ w.action.label | translate }}</a>
      </div>
    </aside>
  `,
  styles: [`
    .phare { display: grid; grid-template-columns: 132px minmax(0, 1fr); gap: 22px; align-items: center;
      padding: 18px 26px 18px 18px; border-radius: var(--radius-lg); background: var(--surface);
      border: 1px solid var(--border); }
    .phare-art { width: 132px; height: 116px; object-fit: cover; object-position: 50% 30%; border-radius: var(--radius-md);
      background: var(--k-papier); }
    .phare-text { display: flex; flex-direction: column; align-items: flex-start; gap: 12px; }
    .phare-sentence { margin: 0; font-size: 27px; line-height: 1.2; }
    :host-context([dir='rtl']) .phare-sentence { font-size: 20px; line-height: 1.6; }
    @media (max-width: 600px) {
      .phare { grid-template-columns: 84px minmax(0, 1fr); gap: 14px; padding: 14px; }
      .phare-art { width: 84px; height: 84px; }
      .phare-sentence { font-size: 23px; }
      :host-context([dir='rtl']) .phare-sentence { font-size: 17px; }
    }
  `]
})
export class PhareWordComponent {
  readonly word = input.required<PhareWord>();
}
