import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { TranslateModule } from '@ngx-translate/core';
import { ChecklistStep } from '../../../core/onboarding/start-checklist';

/**
 * Start checklist at the top of a dashboard: the steps in order, the current one
 * with its button, the next ones locked until the one before is done.
 */
@Component({
  selector: 'app-start-checklist',
  standalone: true,
  imports: [RouterLink, MatIconModule, TranslateModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="checklist" data-guide="checklist" [attr.aria-labelledby]="'checklist-title'">
      <header class="head">
        <h2 id="checklist-title">{{ 'CHECKLIST.TITLE' | translate }}</h2>
        <span class="count">{{ 'CHECKLIST.PROGRESS' | translate: { done: doneCount(), total: steps().length } }}</span>
      </header>
      <ol class="steps">
        @for (step of steps(); track step.id; let i = $index) {
          <li class="step" [attr.data-state]="step.state" [attr.data-step]="step.id"
              [attr.aria-current]="step.state === 'current' ? 'step' : null">
            <span class="marker" aria-hidden="true">
              @switch (step.state) {
                @case ('done') { <mat-icon>check</mat-icon> }
                @case ('locked') { <mat-icon>lock</mat-icon> }
                @default { {{ i + 1 }} }
              }
            </span>
            <div class="body">
              <span class="title">{{ prefix() + step.id + '.TITLE' | translate }}</span>
              @if (step.state === 'current') {
                <span class="text">{{ prefix() + step.id + '.TEXT' | translate }}</span>
                <a class="k-btn k-btn-primary k-btn-sm go" [routerLink]="step.route">
                  {{ prefix() + step.id + '.CTA' | translate }}
                  <mat-icon class="k-flip-rtl">arrow_forward</mat-icon>
                </a>
              } @else if (step.state === 'locked') {
                <span class="text muted">{{ 'CHECKLIST.LOCKED' | translate }}</span>
              } @else {
                <span class="sr-only">{{ 'CHECKLIST.DONE' | translate }}</span>
              }
            </div>
          </li>
        }
      </ol>
    </section>
  `,
  styles: [`
    :host { display: block; margin-bottom: 20px; }
    .checklist {
      background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius-lg);
      padding: 20px 22px; box-shadow: var(--shadow-card);
    }
    .head { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin-bottom: 14px; }
    h2 { font-family: var(--font-display); font-size: 18px; font-weight: 700; margin: 0; color: var(--text); }
    .count { font-size: 14px; color: var(--text-muted); }
    .steps { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
    .step {
      display: flex; gap: 12px; align-items: flex-start; padding: 14px; border-radius: var(--radius-md);
      border: 1px solid var(--border); background: var(--bg); min-width: 0;
    }
    .step[data-state='current'] { border-color: var(--k-cobalt); border-width: 2px; padding: 13px; background: var(--surface); }
    .step[data-state='locked'] { opacity: .65; }
    .marker {
      flex: none; width: 30px; height: 30px; border-radius: 50%; display: grid; place-items: center;
      font-weight: 700; font-size: 14px; background: var(--surface-2); color: var(--text);
    }
    .marker mat-icon { font-size: 18px; width: 18px; height: 18px; }
    .step[data-state='done'] .marker { background: var(--success); color: #fff; }
    .step[data-state='current'] .marker { background: var(--k-cobalt); color: #fff; }
    .body { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
    .title { font-weight: 600; color: var(--text); }
    .step[data-state='done'] .title { text-decoration: line-through; text-decoration-color: var(--text-muted); color: var(--text-muted); }
    .text { font-size: 14px; color: var(--text-soft); }
    .muted { color: var(--text-muted); }
    .go { align-self: flex-start; margin-top: 4px; }
    .go mat-icon { font-size: 18px; width: 18px; height: 18px; }
    .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
    @media (max-width: 1100px) { .steps { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    @media (max-width: 600px) {
      .checklist { padding: 16px; }
      .steps { grid-template-columns: 1fr; gap: 8px; }
      .step { padding: 10px 12px; }
      .step[data-state='current'] { padding: 9px 11px; }
    }
  `]
})
export class StartChecklistComponent {
  readonly steps = input.required<ChecklistStep[]>();
  /** CHECKLIST.FREELANCER. or CHECKLIST.CLIENT. */
  readonly prefix = input.required<string>();
  readonly doneCount = computed(() => this.steps().filter(s => s.state === 'done').length);
}
