import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { TranslateModule } from '@ngx-translate/core';
import { InvitationService } from '../../../core/services/invitation.service';
import { NotifyService } from '../../../core/services/notify.service';
import { Invitation } from '../../../core/models/invitation.model';
import { ProjectStatus } from '../../../core/models/project.model';
import { AmountPipe } from '../../../shared/pipes/amount.pipe';
import { LocalDatePipe } from '../../../shared/pipes/local-date.pipe';
import { WriteButtonComponent } from '../../../shared/components/write-button/write-button';
import { statusTone } from '../../../shared/utils/brand-colors';

/** "Mes invitations": the companies that invite the freelancer to their projects. */
@Component({
  selector: 'app-freelancer-invitations',
  standalone: true,
  imports: [RouterLink, MatIconModule, MatProgressSpinnerModule, TranslateModule, AmountPipe, LocalDatePipe, WriteButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './invitations.html',
  styleUrl: './invitations.scss'
})
export class FreelancerInvitationsComponent implements OnInit {
  private readonly invitations = inject(InvitationService);
  private readonly notify = inject(NotifyService);

  readonly loading = signal(true);
  readonly list = signal<Invitation[]>([]);
  readonly answering = signal<number | null>(null);
  readonly pendingCount = computed(() => this.list().filter(i => i.status === 'PENDING').length);
  readonly tone = statusTone;

  ngOnInit(): void {
    this.invitations.mine().subscribe({
      next: list => {
        this.list.set(list);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  /** Still waiting for an answer, on a project that is still open. */
  canAnswer(i: Invitation): boolean {
    return i.status === 'PENDING' && i.projectStatus === ProjectStatus.OPEN;
  }

  accept(i: Invitation): void {
    this.answer(i, this.invitations.accept(i.id), 'INVITATIONS.ACCEPTED_TOAST');
  }

  decline(i: Invitation): void {
    this.answer(i, this.invitations.decline(i.id), 'INVITATIONS.DECLINED_TOAST');
  }

  private answer(i: Invitation, request: ReturnType<InvitationService['accept']>, toast: string): void {
    if (this.answering()) return;
    this.answering.set(i.id);
    request.subscribe({
      next: updated => {
        this.list.update(list => list.map(x => (x.id === updated.id ? updated : x)));
        this.answering.set(null);
        this.notify.success(toast, { title: updated.projectTitle ?? '' });
      },
      error: () => this.answering.set(null)
    });
  }
}
