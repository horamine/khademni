import { ChangeDetectionStrategy, Component, Injectable, inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { TranslateModule } from '@ngx-translate/core';
import { Observable, map } from 'rxjs';

export interface ConfirmData {
  /** Translation key of the question. */
  message: string;
  params?: Record<string, unknown>;
  /** Translation key of the confirm button (default COMMON.CONFIRM). */
  confirm?: string;
  /** Red confirm button for destructive actions. */
  danger?: boolean;
}

/** Translated, right-to-left aware replacement for window.confirm(). */
@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [MatDialogModule, MatButtonModule, TranslateModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2 mat-dialog-title>{{ 'COMMON.CONFIRM_TITLE' | translate }}</h2>
    <mat-dialog-content>
      <p class="confirm-message">{{ data.message | translate: data.params }}</p>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" [mat-dialog-close]="false">{{ 'COMMON.CANCEL' | translate }}</button>
      <button mat-flat-button type="button" [class.confirm-danger]="data.danger" [mat-dialog-close]="true" cdkFocusInitial>
        {{ (data.confirm ?? 'COMMON.CONFIRM') | translate }}
      </button>
    </mat-dialog-actions>
  `,
  styles: `
    .confirm-message { margin: 0; line-height: 1.5; }
    .confirm-danger { --mat-button-filled-container-color: var(--error); }
  `
})
export class ConfirmDialogComponent {
  readonly data = inject<ConfirmData>(MAT_DIALOG_DATA);
}

@Injectable({ providedIn: 'root' })
export class ConfirmService {
  private readonly dialog = inject(MatDialog);

  /** Emits true when the user confirms, false otherwise. */
  ask(data: ConfirmData): Observable<boolean> {
    return this.dialog
      .open(ConfirmDialogComponent, { data, width: '440px', maxWidth: '92vw' })
      .afterClosed()
      .pipe(map(result => result === true));
  }
}
