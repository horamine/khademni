import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { TranslateModule } from '@ngx-translate/core';
import { MatchReason } from '../../../core/models/match.model';

/** The reasons of a compatibility score: "4 compétences sur 5", "Tarif dans le budget"… */
@Component({
  selector: 'app-match-reasons',
  standalone: true,
  imports: [MatIconModule, TranslateModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ul class="reasons" [attr.aria-label]="'MATCH.REASONS_LABEL' | translate">
      @for (reason of reasons(); track reason.code) {
        <li [class.positive]="reason.positive">
          <mat-icon aria-hidden="true">{{ reason.positive ? 'check' : 'remove' }}</mat-icon>
          {{ 'MATCH.REASONS.' + key(reason) | translate: reason.params }}
        </li>
      }
    </ul>
  `,
  styles: [`
    :host { display: block; }
    .reasons { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 6px; }
    li {
      display: inline-flex; align-items: center; gap: 4px;
      padding: 3px 10px 3px 8px; border-radius: 999px;
      background: var(--k-creme); color: var(--k-texte-2); border: 1px solid var(--k-bordure);
      font-size: 12.5px; line-height: 1.4;
    }
    li.positive { color: var(--k-encre); border-color: var(--k-cobalt); }
    mat-icon { width: 16px; height: 16px; font-size: 16px; }
    li.positive mat-icon { color: var(--k-cobalt); }
  `]
})
export class MatchReasonsComponent {
  readonly reasons = input<MatchReason[] | null | undefined>([]);

  /** "1 compétence sur 3", "4 compétences sur 5". */
  key(reason: MatchReason): string {
    return reason.code === 'SKILLS' && (reason.params['matched'] ?? 0) <= 1 ? 'SKILLS_ONE' : reason.code;
  }
}
