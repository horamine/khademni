import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { TranslateModule } from '@ngx-translate/core';
import { Criterion } from '../../../core/models/selection.model';
import { LocalizedPipe } from '../../pipes/localized.pipe';
import { ProofTypeIconPipe } from '../../pipes/proof-type-icon.pipe';

/**
 * Checklist du standard (DESIGN.md, composant signature): the criteria of a métier,
 * numbered, each with the proof expected. In the dossier it also shows which
 * criteria already have their proof, and lets the freelancer jump to one.
 */
@Component({
  selector: 'app-standard-checklist',
  standalone: true,
  imports: [MatIconModule, TranslateModule, LocalizedPipe, ProofTypeIconPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ol class="checklist" [class.compact]="compact()">
      @for (c of criteria(); track c.id; let i = $index) {
        <li class="item" [class.done]="done().includes(c.id)" [class.active]="active() === c.id">
          @if (selectable()) {
            <button type="button" class="hit" (click)="picked.emit(c.id)"
              [attr.aria-current]="active() === c.id ? 'step' : null">
              <span class="num" aria-hidden="true">
                @if (done().includes(c.id)) { <mat-icon>check</mat-icon> } @else { {{ i + 1 }} }
              </span>
              <span class="text">
                <span class="title">{{ c | localized:'title' }}</span>
                @if (done().includes(c.id)) {
                  <span class="sr-only">{{ 'SELECTION.CHECKLIST.DONE' | translate }}</span>
                }
              </span>
            </button>
          } @else {
            <span class="num" aria-hidden="true">{{ i + 1 }}</span>
            <span class="text">
              <span class="title">{{ c | localized:'title' }}</span>
              @if (!compact() && (c | localized:'description')) {
                <span class="desc">{{ c | localized:'description' }}</span>
              }
              <span class="proof">
                <mat-icon aria-hidden="true">{{ c.proofType | proofTypeIcon }}</mat-icon>
                {{ 'SELECTION.PROOF_TYPES.' + c.proofType | translate }}
              </span>
            </span>
          }
        </li>
      }
    </ol>
  `,
  styles: `
    :host { display: block; }
    .checklist { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 14px; }
    .item {
      display: flex; gap: 16px; align-items: flex-start;
      padding: 18px 20px; background: var(--surface); border: 1px solid var(--border);
      border-radius: var(--radius-md); box-shadow: var(--shadow-card);
    }
    .num {
      flex: 0 0 auto; width: 36px; height: 36px; border-radius: 50%;
      display: inline-flex; align-items: center; justify-content: center;
      border: 2px solid var(--text); font-family: var(--font-display); font-weight: 700; font-size: 15px;
      mat-icon { font-size: 20px; width: 20px; height: 20px; }
    }
    .text { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
    .title {
      font-family: var(--font-display); font-weight: 700; font-size: 17px; line-height: 1.3;
      letter-spacing: calc(-0.02em * var(--k-track));
    }
    .desc { color: var(--text-muted); font-size: 15px; }
    .proof {
      display: inline-flex; align-items: center; gap: 6px; align-self: flex-start;
      padding: 3px 12px 3px 10px; border-radius: var(--radius-pill);
      background: var(--surface-2); color: var(--primary); font-size: 13px; font-weight: 600;
      mat-icon { font-size: 17px; width: 17px; height: 17px; }
    }
    .done .num { background: var(--k-encre); border-color: var(--k-encre); color: var(--k-creme); }
    :host-context([data-theme="dark"]) .done .num { background: var(--k-creme); border-color: var(--k-creme); color: var(--k-encre); }

    /* Compact: the list beside the steps of the dossier */
    .compact { gap: 6px; }
    .compact .item { padding: 0; border: none; box-shadow: none; background: transparent; }
    .compact .num { width: 28px; height: 28px; font-size: 13px; }
    .compact .title { font-size: 14px; font-family: var(--font-body); font-weight: 600; letter-spacing: 0; }
    .hit {
      display: flex; gap: 12px; align-items: center; width: 100%; padding: 8px 10px;
      border: none; background: transparent; color: inherit; text-align: start; cursor: pointer;
      border-radius: var(--radius-sm); font: inherit;
      &:hover { background: var(--surface-2); }
    }
    .active .hit { background: var(--surface-2); }
    .active .num { border-color: var(--k-cobalt); color: var(--k-cobalt); }
  `
})
export class StandardChecklistComponent {
  readonly criteria = input.required<Criterion[]>();
  /** Ids of the criteria that have their proof. */
  readonly done = input<number[]>([]);
  /** Id of the criterion being edited. */
  readonly active = input<number | null>(null);
  readonly compact = input(false);
  /** The items are buttons that emit {@link picked}. */
  readonly selectable = input(false);
  readonly picked = output<number>();
}
