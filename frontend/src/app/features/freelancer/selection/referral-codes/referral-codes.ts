import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { TranslateModule } from '@ngx-translate/core';
import { SelectionService } from '../../../../core/services/selection.service';
import { NotifyService } from '../../../../core/services/notify.service';
import { ReferralCode } from '../../../../core/models/selection.model';
import { LocalDatePipe } from '../../../../shared/pipes/local-date.pipe';

/** The 3 referral codes of a member, each with a copy button. */
@Component({
  selector: 'app-referral-codes',
  standalone: true,
  imports: [MatIconModule, TranslateModule, LocalDatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="codes">
      <h2 class="k-section-title">{{ 'SELECTION.REFERRAL.TITLE' | translate }}</h2>
      <p class="muted intro">{{ 'SELECTION.REFERRAL.INTRO' | translate }}</p>
      <ul class="list">
        @for (c of codes(); track c.code) {
          <li class="code" [class.used]="c.used">
            <span class="value" dir="ltr">{{ c.code }}</span>
            @if (c.used) {
              <span class="state">{{ 'SELECTION.REFERRAL.USED_BY' | translate: { name: c.usedBy ?? '', date: (c.usedAt | localDate:'long') } }}</span>
            } @else {
              <span class="state">{{ 'SELECTION.REFERRAL.FREE' | translate }}</span>
              <button type="button" class="copy" (click)="copy(c.code)"
                [attr.aria-label]="'SELECTION.REFERRAL.COPY_CODE' | translate: { code: c.code }">
                <mat-icon aria-hidden="true">{{ copied() === c.code ? 'check' : 'content_copy' }}</mat-icon>
                {{ (copied() === c.code ? 'SELECTION.REFERRAL.COPIED' : 'SELECTION.REFERRAL.COPY') | translate }}
              </button>
            }
          </li>
        }
      </ul>
    </section>
  `,
  styles: `
    :host { display: block; }
    .intro { margin: -8px 0 16px; max-width: 560px; }
    .list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; max-width: 560px; }
    .code {
      display: flex; flex-wrap: wrap; align-items: center; gap: 8px 16px;
      padding: 12px 16px; border-radius: var(--radius-md); background: var(--surface); border: 1px solid var(--border);
      &.used { opacity: 0.6; .value { text-decoration: line-through; } }
    }
    .value { font: 700 18px/1 var(--font-body); letter-spacing: 0.12em; }
    .state { flex: 1 1 140px; font-size: 13px; color: var(--text-muted); }
    .copy {
      display: inline-flex; align-items: center; gap: 6px; padding: 8px 14px;
      border-radius: var(--radius-pill); border: 1.5px solid var(--text); background: transparent;
      color: var(--text); font: 600 14px/1 var(--font-body); cursor: pointer;
      mat-icon { font-size: 17px; width: 17px; height: 17px; }
      &:hover { background: var(--surface-2); }
    }
  `
})
export class ReferralCodesComponent implements OnInit {
  private readonly selection = inject(SelectionService);
  private readonly notify = inject(NotifyService);

  readonly codes = signal<ReferralCode[]>([]);
  readonly copied = signal<string | null>(null);

  ngOnInit(): void {
    this.selection.myReferralCodes().subscribe({ next: c => this.codes.set(c), error: () => undefined });
  }

  async copy(code: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(code);
      this.copied.set(code);
      this.notify.success('SELECTION.REFERRAL.COPIED_TOAST', { code });
      setTimeout(() => this.copied() === code && this.copied.set(null), 2500);
    } catch {
      this.notify.error('SELECTION.REFERRAL.COPY_ERROR');
    }
  }
}
