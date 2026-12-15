import { ChangeDetectionStrategy, Component, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { TranslateModule } from '@ngx-translate/core';
import { COMMENT_MAX_LENGTH, FeedComment, FeedPost } from '../../core/models/social.model';
import { Role } from '../../core/models/user.model';
import { SocialService } from '../../core/services/social.service';
import { NotifyService } from '../../core/services/notify.service';
import { ConfirmService } from '../../shared/components/confirm-dialog/confirm-dialog';
import { FreelancerAvatarComponent } from '../../shared/components/freelancer-avatar/freelancer-avatar';
import { IconeComponent } from '../../shared/gravure/icone';
import { LocalDatePipe } from '../../shared/pipes/local-date.pipe';

/**
 * A publication of the feed: author with « + Suivre », text, then J'aime, Commenter, Partager
 * and « Envoyer un message ». No figure: neither likes nor comments are counted.
 * A visitor sees the same card; each action leads to « Rejoindre Khademni ».
 */
@Component({
  selector: 'app-post-card',
  standalone: true,
  imports: [FormsModule, RouterLink, MatIconModule, MatMenuModule, TranslateModule, FreelancerAvatarComponent, LocalDatePipe, IconeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './post-card.html',
  styleUrl: './post-card.scss'
})
export class PostCardComponent {
  private readonly social = inject(SocialService);
  private readonly notify = inject(NotifyService);
  private readonly confirm = inject(ConfirmService);

  readonly post = input.required<FeedPost>();
  readonly signedIn = input(false);
  readonly admin = input(false);
  readonly changed = output<FeedPost>();
  readonly removed = output<number>();
  readonly followChange = output<{ userId: number; following: boolean }>();
  readonly message = output<number>();

  readonly Role = Role;
  readonly maxComment = COMMENT_MAX_LENGTH;
  readonly commenting = signal(false);
  readonly sending = signal(false);
  readonly busy = signal(false);
  draft = '';

  toggleLike(): void {
    const p = this.post();
    const liked = !p.liked;
    this.changed.emit({ ...p, liked });
    this.social.setLiked(p.id, liked).subscribe({
      error: () => this.changed.emit({ ...this.post(), liked: !liked })
    });
  }

  toggleFollow(): void {
    const p = this.post();
    const following = !p.following;
    this.busy.set(true);
    this.social.setFollowing(p.author.id, following).subscribe({
      next: value => {
        this.busy.set(false);
        this.followChange.emit({ userId: p.author.id, following: value });
      },
      error: () => this.busy.set(false)
    });
  }

  openComments(): void {
    this.commenting.set(true);
    setTimeout(() => document.getElementById(`comment-${this.post().id}`)?.focus());
  }

  loadAllComments(): void {
    const p = this.post();
    this.social.comments(p.id).subscribe(comments => this.changed.emit({ ...this.post(), comments, moreComments: false }));
  }

  sendComment(): void {
    const text = this.draft.trim();
    if (!text || this.sending()) return;
    this.sending.set(true);
    this.social.comment(this.post().id, text).subscribe({
      next: comment => {
        this.sending.set(false);
        this.draft = '';
        const p = this.post();
        this.changed.emit({ ...p, comments: [...p.comments, comment] });
      },
      error: () => this.sending.set(false)
    });
  }

  deleteComment(comment: FeedComment): void {
    this.confirm.ask({ message: 'PLATFORM.FEED.CONFIRM_DELETE_COMMENT', confirm: 'COMMON.DELETE', danger: true })
      .subscribe(ok => {
        if (!ok) return;
        this.social.deleteComment(this.post().id, comment.id).subscribe(() => {
          const p = this.post();
          this.changed.emit({ ...p, comments: p.comments.filter(c => c.id !== comment.id) });
        });
      });
  }

  /** « Partager »: the share sheet of the phone, else the link copied. */
  share(): void {
    const url = `${location.origin}/accueil#post-${this.post().id}`;
    const nav = navigator as Navigator & { share?: (data: ShareData) => Promise<void> };
    if (nav.share) {
      nav.share({ url, text: this.post().content.slice(0, 140) }).catch(() => undefined);
      return;
    }
    navigator.clipboard?.writeText(url).then(
      () => this.notify.success('PLATFORM.FEED.LINK_COPIED'),
      () => this.notify.info('PLATFORM.FEED.LINK_COPIED'));
  }

  report(): void {
    this.confirm.ask({ message: 'PLATFORM.FEED.CONFIRM_REPORT', confirm: 'PLATFORM.FEED.REPORT' })
      .subscribe(ok => {
        if (ok) this.social.report(this.post().id).subscribe(() => this.notify.success('PLATFORM.FEED.REPORTED'));
      });
  }

  remove(): void {
    this.confirm.ask({ message: 'PLATFORM.FEED.CONFIRM_DELETE', confirm: 'COMMON.DELETE', danger: true })
      .subscribe(ok => {
        if (ok) this.social.deletePost(this.post().id).subscribe(() => this.removed.emit(this.post().id));
      });
  }
}
