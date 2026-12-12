import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { TranslateModule } from '@ngx-translate/core';
import { finalize } from 'rxjs';
import { SelectionService } from '../../../core/services/selection.service';
import { ProofView } from '../../../core/models/selection.model';

/**
 * A proof of a dossier, read-only: a link or a video opens in a new tab, a text is
 * shown as written, a file (which needs the token) is fetched then opened.
 */
@Component({
  selector: 'app-proof-view',
  standalone: true,
  imports: [MatIconModule, TranslateModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (proof(); as p) {
      @switch (p.type) {
        @case ('TEXT') { <p class="text" dir="auto">{{ p.value }}</p> }
        @case ('FILE') {
          <button type="button" class="open" (click)="openFile(p.fileUrl!)" [disabled]="opening()">
            <mat-icon aria-hidden="true">description</mat-icon>{{ 'SELECTION.PROOF.OPEN_FILE' | translate }}
          </button>
        }
        @default {
          <a class="open" [href]="p.value" target="_blank" rel="noopener noreferrer nofollow" dir="ltr">
            <mat-icon aria-hidden="true">{{ p.type === 'VIDEO' ? 'smart_display' : 'link' }}</mat-icon>
            <span class="url">{{ p.value }}</span>
          </a>
        }
      }
    } @else {
      <p class="none">{{ 'SELECTION.PROOF.NONE' | translate }}</p>
    }
  `,
  styles: `
    :host { display: block; min-width: 0; }
    .text {
      margin: 0; padding: 14px 16px; border-radius: 14px; background: var(--bg);
      white-space: pre-wrap; overflow-wrap: anywhere; line-height: 1.6;
    }
    .open {
      display: inline-flex; align-items: center; gap: 8px; max-width: 100%;
      padding: 8px 14px; border-radius: var(--radius-pill); border: 1.5px solid var(--border);
      background: var(--surface); color: var(--primary); font: 600 14px/1.3 var(--font-body);
      text-decoration: none; cursor: pointer;
      &:hover { border-color: var(--primary); }
      mat-icon { flex: 0 0 auto; font-size: 19px; width: 19px; height: 19px; }
    }
    .url { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .none { margin: 0; color: var(--text-muted); font-style: italic; }
  `
})
export class ProofViewComponent {
  private readonly selection = inject(SelectionService);

  readonly proof = input<ProofView | null | undefined>(null);
  readonly opening = signal(false);

  openFile(fileUrl: string): void {
    // Opened before the download so that the browser does not block it as a pop-up
    const tab = window.open('', '_blank');
    this.opening.set(true);
    this.selection.proofFile(fileUrl).pipe(finalize(() => this.opening.set(false))).subscribe({
      next: blob => {
        const url = URL.createObjectURL(blob);
        if (tab) {
          tab.opener = null;
          tab.location.href = url;
        } else {
          window.open(url, '_blank', 'noopener');
        }
        setTimeout(() => URL.revokeObjectURL(url), 60_000);
      },
      error: () => {
        tab?.close();
      }
    });
  }
}
