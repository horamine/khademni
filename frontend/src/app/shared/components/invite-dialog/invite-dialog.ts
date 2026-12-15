import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { TranslateModule } from '@ngx-translate/core';
import { forkJoin } from 'rxjs';
import { ProjectService } from '../../../core/services/project.service';
import { InvitationService } from '../../../core/services/invitation.service';
import { NotifyService } from '../../../core/services/notify.service';
import { Project, ProjectStatus } from '../../../core/models/project.model';
import { Invitation, INVITATION_MESSAGE_MAX } from '../../../core/models/invitation.model';
import { AmountPipe } from '../../pipes/amount.pipe';

export interface InviteDialogData {
  freelancerId: number;
  freelancerName: string;
}

/** A project of the company, as the dialog offers it. */
export interface InvitableProject {
  project: Project;
  /** Already invited to it (any answer): cannot be invited again. */
  invited: boolean;
}

/** The open projects of the company, those already used for this freelancer last. */
export function invitableProjects(projects: Project[], sent: Invitation[]): InvitableProject[] {
  const invited = new Set(sent.map(i => i.projectId));
  return projects
    .filter(p => p.status === ProjectStatus.OPEN)
    .map(project => ({ project, invited: invited.has(project.id!) }))
    .sort((a, b) => Number(a.invited) - Number(b.invited));
}

/** "Inviter à un projet": the company picks one of its open projects and may add a word. */
@Component({
  selector: 'app-invite-dialog',
  standalone: true,
  imports: [FormsModule, RouterLink, MatDialogModule, MatIconModule, MatProgressSpinnerModule, TranslateModule, AmountPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2 mat-dialog-title>{{ 'INVITATIONS.DIALOG_TITLE' | translate: { name: data.freelancerName } }}</h2>
    <mat-dialog-content>
      @if (loading()) {
        <div class="center"><mat-spinner diameter="32" /></div>
      } @else if (options().length === 0) {
        <p class="empty">{{ 'INVITATIONS.NO_OPEN_PROJECT' | translate }}</p>
        <a class="k-btn k-btn-outline k-btn-sm" routerLink="/client/create-project" mat-dialog-close>
          {{ 'SIDEBAR.NEW_PROJECT' | translate }}
        </a>
      } @else {
        <fieldset class="projects">
          <legend>{{ 'INVITATIONS.CHOOSE_PROJECT' | translate }}</legend>
          @for (option of options(); track option.project.id) {
            <label class="project" [class.selected]="projectId() === option.project.id" [class.disabled]="option.invited">
              <input type="radio" name="project" [value]="option.project.id" [disabled]="option.invited"
                     [checked]="projectId() === option.project.id" (change)="projectId.set(option.project.id!)" />
              <span class="title" dir="auto">{{ option.project.title }}</span>
              <span class="meta">
                {{ option.project.budget | amount }}
                @if (option.invited) { · {{ 'INVITATIONS.ALREADY_INVITED' | translate }} }
              </span>
            </label>
          }
        </fieldset>
        <label class="message">
          <span>{{ 'INVITATIONS.MESSAGE_LABEL' | translate }}</span>
          <textarea dir="auto" rows="4" [maxLength]="max" [(ngModel)]="message"
                    [placeholder]="'INVITATIONS.MESSAGE_PLACEHOLDER' | translate"></textarea>
          <small class="count" dir="ltr">{{ message.length }} / {{ max }}</small>
        </label>
      }
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button type="button" class="k-btn k-btn-outline k-btn-sm" mat-dialog-close>{{ 'COMMON.CANCEL' | translate }}</button>
      @if (options().length) {
        <button type="button" class="k-btn k-btn-primary k-btn-sm" [disabled]="!projectId() || sending()" (click)="send()">
          {{ 'INVITATIONS.SEND' | translate }}
        </button>
      }
    </mat-dialog-actions>
  `,
  styles: [`
    .center { display: flex; justify-content: center; padding: 24px; }
    .empty { color: var(--k-texte-2); margin: 0 0 12px; }
    .projects { border: 0; margin: 0 0 16px; padding: 0; display: flex; flex-direction: column; gap: 8px; min-width: min(420px, 100%); }
    legend { font-weight: 600; margin-bottom: 8px; color: var(--k-encre); }
    .project {
      display: grid; grid-template-columns: auto 1fr; column-gap: 10px; align-items: center;
      padding: 10px 14px; border: 1px solid var(--k-bordure); border-radius: 14px; cursor: pointer; background: var(--k-blanc, #fff);
    }
    .project.selected { border-color: var(--k-cobalt); box-shadow: inset 0 0 0 1px var(--k-cobalt); }
    .project.disabled { opacity: 0.6; cursor: default; }
    .project input { grid-row: span 2; accent-color: var(--k-cobalt); }
    .title { font-weight: 600; color: var(--k-encre); }
    .meta { font-size: 13px; color: var(--k-texte-2); }
    .message { display: flex; flex-direction: column; gap: 6px; color: var(--k-encre); }
    textarea {
      font: inherit; padding: 10px 12px; border: 1px solid var(--k-bordure); border-radius: 12px; resize: vertical;
      background: var(--k-blanc, #fff); color: var(--k-encre);
    }
    textarea:focus-visible { outline: 2px solid var(--k-cobalt); outline-offset: 1px; }
    .count { align-self: flex-end; color: var(--k-texte-2); }
  `]
})
export class InviteDialogComponent implements OnInit {
  readonly data = inject<InviteDialogData>(MAT_DIALOG_DATA);
  private readonly dialogRef = inject(MatDialogRef<InviteDialogComponent, Invitation>);
  private readonly projects = inject(ProjectService);
  private readonly invitations = inject(InvitationService);
  private readonly notify = inject(NotifyService);

  readonly max = INVITATION_MESSAGE_MAX;
  readonly loading = signal(true);
  readonly sending = signal(false);
  readonly options = signal<InvitableProject[]>([]);
  readonly projectId = signal<number | null>(null);
  message = '';

  ngOnInit(): void {
    forkJoin({ projects: this.projects.getMyProjects(), sent: this.invitations.sentTo(this.data.freelancerId) }).subscribe({
      next: ({ projects, sent }) => {
        const options = invitableProjects(projects, sent);
        this.options.set(options);
        const first = options.find(o => !o.invited);
        if (first) this.projectId.set(first.project.id!);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  send(): void {
    const projectId = this.projectId();
    if (!projectId || this.sending()) return;
    this.sending.set(true);
    const text = this.message.trim();
    this.invitations.invite(projectId, this.data.freelancerId, text || null).subscribe({
      next: invitation => {
        this.notify.next('NEXT.DONE.INVITATION', 'NEXT.STEP.ANSWER', { name: this.data.freelancerName });
        this.dialogRef.close(invitation);
      },
      error: () => this.sending.set(false)
    });
  }
}

/** Opens "Inviter à un projet" for a member. */
export function openInviteDialog(dialog: MatDialog, data: InviteDialogData): MatDialogRef<InviteDialogComponent, Invitation> {
  return dialog.open(InviteDialogComponent, { data, width: '520px', maxWidth: '95vw' });
}
