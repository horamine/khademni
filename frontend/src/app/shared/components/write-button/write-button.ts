import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { TranslateModule } from '@ngx-translate/core';
import { MessagingService } from '../../../core/services/messaging.service';

/**
 * « Écrire » from an application or a contract: opens the conversation of the
 * application (a contract carries its applicationId) on the Messages page.
 */
@Component({
  selector: 'app-write-button',
  standalone: true,
  imports: [MatIconModule, TranslateModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button type="button" class="k-btn k-btn-outline k-btn-sm write-btn" (click)="open()" [disabled]="opening()">
      <mat-icon aria-hidden="true">chat_bubble_outline</mat-icon>
      {{ 'MESSAGES.WRITE' | translate }}
    </button>
  `,
  styles: [`
    .write-btn { display: inline-flex; align-items: center; gap: 6px; padding: 8px 16px; font-size: 14px; }
    .write-btn mat-icon { font-size: 18px; width: 18px; height: 18px; }
  `]
})
export class WriteButtonComponent {
  private readonly messaging = inject(MessagingService);
  private readonly router = inject(Router);

  readonly applicationId = input.required<number>();
  readonly opening = signal(false);

  open(): void {
    this.opening.set(true);
    this.messaging.openForApplication(this.applicationId()).subscribe({
      next: conversation => {
        this.opening.set(false);
        this.router.navigate(['/messages', conversation.id]);
      },
      error: () => this.opening.set(false)
    });
  }
}
