import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { TranslateModule } from '@ngx-translate/core';

export interface QuickAction {
  labelKey: string;
  icon: string;
  route: string;
  /** « Publier un projet » is safran, like « Publier une mission » in DESIGN.md. */
  tone?: 'safran' | 'encre';
  badge?: number;
}

/** The action buttons at the very top of a dashboard. */
@Component({
  selector: 'app-quick-actions',
  standalone: true,
  imports: [RouterLink, MatIconModule, TranslateModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav class="actions" data-guide="quick-actions" [attr.aria-label]="'DASHBOARD.QUICK_ACTIONS' | translate">
      @for (a of actions(); track a.route) {
        <a class="action" [routerLink]="a.route" [attr.data-tone]="a.tone ?? null" [attr.data-action]="a.route">
          <mat-icon aria-hidden="true">{{ a.icon }}</mat-icon>
          <span>{{ a.labelKey | translate }}</span>
          @if (a.badge) { <span class="badge">{{ a.badge > 99 ? '99+' : a.badge }}</span> }
        </a>
      }
    </nav>
  `,
  styles: [`
    :host { display: block; margin-bottom: 20px; }
    .actions { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
    .action {
      position: relative; display: flex; align-items: center; gap: 10px; min-height: 56px; padding: 12px 18px;
      border-radius: var(--radius-pill); text-decoration: none; font-weight: 600; color: var(--text);
      background: var(--surface); border: 1.5px solid var(--border); transition: transform .15s ease, border-color .2s ease;
    }
    .action:hover { transform: translateY(-1px); border-color: var(--text); }
    .action:focus-visible { outline: 3px solid var(--k-safran); outline-offset: 2px; }
    .action[data-tone='safran'] { background: var(--k-safran); border-color: var(--k-safran); color: var(--k-encre); }
    .action[data-tone='encre'] { background: var(--k-encre); border-color: var(--k-encre); color: var(--k-creme); }
    .action span:not(.badge) { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .badge { margin-inline-start: auto; min-width: 22px; padding: 0 6px; border-radius: 11px; font-size: 12px; line-height: 22px;
      text-align: center; background: var(--k-cobalt); color: #fff; }
    @media (max-width: 900px) { .actions { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; } }
    @media (max-width: 600px) {
      .action { min-height: 52px; padding: 10px 14px; gap: 8px; font-size: 14px; border-radius: 16px; }
      .action span:not(.badge) { white-space: normal; line-height: 1.2; }
    }
  `]
})
export class QuickActionsComponent {
  readonly actions = input.required<QuickAction[]>();
}
