import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { NotificationsService } from '../../../core/services/notifications.service';
import { AppNotification } from '../../../core/models/messaging.model';
import { LocalDatePipe } from '../../pipes/local-date.pipe';
import { IconeComponent } from '../../gravure/icone';

/**
 * Bell of the top bar: unread count, latest notifications, « Tout marquer comme lu ».
 * `gravee`: the engraved bell of the platform (docs/design/khademni-plateforme-recit.html).
 */
@Component({
  selector: 'app-notification-bell',
  standalone: true,
  imports: [MatIconModule, MatButtonModule, MatMenuModule, MatTooltipModule, TranslateModule, LocalDatePipe, IconeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.gravee]': 'gravee()' },
  templateUrl: './notification-bell.html',
  styleUrl: './notification-bell.scss'
})
export class NotificationBellComponent {
  protected readonly notifications = inject(NotificationsService);
  private readonly router = inject(Router);
  private readonly translate = inject(TranslateService);

  /** Engraved bell instead of the Material one. */
  readonly gravee = input(false);

  text(n: AppNotification): string {
    return this.translate.instant(`NOTIFICATIONS.TYPES.${n.type}`, {
      title: n.title ?? '',
      name: n.actorName || this.translate.instant('MESSAGES.SOMEONE')
    });
  }

  open(n: AppNotification): void {
    const go = () => this.router.navigateByUrl(n.link);
    if (n.readAt) {
      go();
    } else {
      this.notifications.markRead(n).subscribe({ next: go, error: go });
    }
  }

  markAllRead(event: Event): void {
    // Keep the menu open
    event.stopPropagation();
    this.notifications.markAllRead();
  }

  loadMore(event: Event): void {
    event.stopPropagation();
    this.notifications.loadMore();
  }
}
