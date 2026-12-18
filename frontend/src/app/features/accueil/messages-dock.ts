import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { Conversation } from '../../core/models/messaging.model';
import { AuthService } from '../../core/services/auth.service';
import { MessagingService } from '../../core/services/messaging.service';
import { RealtimeService } from '../../core/services/realtime.service';
import { LocalDatePipe } from '../../shared/pipes/local-date.pipe';

/** Conversations shown in the panel. */
export const DOCK_SIZE = 4;

/** The other person of a conversation, as the Messages page names them. */
export function otherName(c: Conversation, me: number | null): string | null {
  if (me === c.clientId) return c.freelancerName ?? null;
  if (me === c.freelancerId) return c.clientName ?? null;
  return c.clientName ?? c.freelancerName ?? null;
}

/** True when the date is today (in the browser's day): the panel then shows the time only. */
export function isToday(value: string | null | undefined, now = new Date()): boolean {
  if (!value) return false;
  const d = new Date(value);
  return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
}

/**
 * « Messages » panel docked at the bottom of the platform home: the last conversations
 * with a dot when unread, linked to the Messages page. Kept up to date by the WebSocket.
 */
@Component({
  selector: 'app-messages-dock',
  standalone: true,
  imports: [RouterLink, MatIconModule, TranslateModule, LocalDatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="dock" [class.open]="open()" [attr.aria-label]="'PLATFORM.DOCK.TITLE' | translate">
      <button type="button" class="dock-head" (click)="open.set(!open())" [attr.aria-expanded]="open()"
        aria-controls="dock-list">
        <span class="me" aria-hidden="true">{{ initials() }}</span>
        <span class="title">{{ 'PLATFORM.DOCK.TITLE' | translate }}</span>
        @if (messaging.unreadTotal() > 0) {
          <span class="count" [attr.aria-label]="'MESSAGES.UNREAD' | translate: { count: messaging.unreadTotal() }">
            {{ messaging.unreadTotal() > 99 ? '99+' : messaging.unreadTotal() }}</span>
        }
        <mat-icon aria-hidden="true">{{ open() ? 'expand_more' : 'expand_less' }}</mat-icon>
      </button>
      @if (open()) {
        <div id="dock-list">
          @for (c of shown(); track c.id) {
            <a class="conv" [routerLink]="['/messages', c.id]" [class.unread]="c.unreadCount > 0">
              <span class="avatar" aria-hidden="true">{{ initialsOf(nameOf(c)) }}</span>
              <span class="main">
                <span class="line">
                  <span dir="auto" class="name">{{ nameOf(c) }}</span>
                  @if (c.lastMessageAt) {
                    <time class="when" [attr.datetime]="c.lastMessageAt">
                      {{ today(c.lastMessageAt) ? (c.lastMessageAt | localDate:'time') : (c.lastMessageAt | localDate:'short') }}
                    </time>
                  }
                </span>
                <span dir="auto" class="preview">{{ c.lastMessagePreview || ('MESSAGES.NO_MESSAGE_YET' | translate) }}</span>
              </span>
              @if (c.unreadCount > 0) {
                <span class="dot"><span class="sr-only">{{ 'NOTIFICATIONS.UNREAD' | translate }}</span></span>
              }
            </a>
          } @empty {
            <p class="empty">{{ 'PLATFORM.DOCK.EMPTY' | translate }}</p>
          }
          <a class="all" routerLink="/messages">{{ 'PLATFORM.DOCK.ALL' | translate }}</a>
        </div>
      }
    </section>
  `,
  styles: [`
    :host { position: fixed; inset-inline-end: 32px; bottom: 0; z-index: 20; width: 340px; max-width: calc(100vw - 24px); }
    .dock {
      background: #FFFFFF; border: 1px solid var(--border); border-bottom: 0;
      border-radius: 14px 14px 0 0; box-shadow: 0 -8px 30px -18px rgba(14, 21, 48, 0.45); overflow: hidden;
    }
    .dock-head {
      width: 100%; display: flex; align-items: center; gap: 10px; padding: 12px 16px; border: 0; cursor: pointer;
      background: var(--k-encre); color: var(--k-creme); font: inherit; text-align: start;
    }
    .me, .avatar {
      flex: none; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center;
      font-family: var(--font-display); font-weight: 700; color: var(--k-encre); background: #EAD7B0;
    }
    .me { width: 28px; height: 28px; font-size: 10px; }
    .title { font-weight: 600; flex: 1; }
    .count {
      min-width: 20px; height: 20px; padding: 0 6px; border-radius: 10px; background: var(--k-safran); color: var(--k-encre);
      font-size: 12px; font-weight: 700; display: inline-flex; align-items: center; justify-content: center;
    }
    #dock-list { max-height: min(320px, 50vh); overflow-y: auto; }
    .conv {
      display: flex; gap: 10px; align-items: center; padding: 12px 16px; border-top: 1px solid var(--border);
      text-decoration: none; color: var(--text);
      &:hover { background: var(--surface-2); }
    }
    .avatar { width: 36px; height: 36px; font-size: 12px; background: #C9D3EA; }
    .main { flex: 1; min-width: 0; display: flex; flex-direction: column; }
    .line { display: flex; justify-content: space-between; gap: 8px; }
    .name { font-size: 14px; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .when { flex: none; font-size: 12px; color: var(--text-muted); }
    .preview { font-size: 13px; color: var(--text-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .unread .name { font-weight: 700; }
    .unread .preview { color: var(--text); }
    .dot { flex: none; width: 8px; height: 8px; border-radius: 50%; background: var(--k-safran); }
    .empty { margin: 0; padding: 14px 16px; font-size: 13px; color: var(--text-muted); border-top: 1px solid var(--border); }
    .all {
      display: block; padding: 10px 16px; border-top: 1px solid var(--border);
      color: var(--primary); font-weight: 600; font-size: 13px; text-decoration: none;
    }
    :host-context([data-theme='dark']) .dock { background: #121A3A; }
    @media (max-width: 767.98px) {
      :host { inset-inline-end: 12px; width: 300px; }
    }
    /* Téléphone : au-dessus de la barre du bas du cadre, jamais caché derrière */
    @media (max-width: 899.98px) {
      :host { bottom: calc(84px + env(safe-area-inset-bottom, 0px)); }
      .dock { border-bottom: 1px solid var(--border); border-radius: 14px; }
    }
  `]
})
export class MessagesDockComponent implements OnInit {
  protected readonly messaging = inject(MessagingService);
  private readonly auth = inject(AuthService);
  private readonly realtime = inject(RealtimeService);
  private readonly translate = inject(TranslateService);
  private readonly destroyRef = inject(DestroyRef);

  /** Opened at first on a wide screen, closed on a phone (it would hide the page). */
  readonly startOpen = input(true);
  readonly open = signal(true);
  readonly conversations = signal<Conversation[]>([]);
  readonly shown = computed(() => this.conversations().slice(0, DOCK_SIZE));
  readonly initials = computed(() => this.initialsOf(this.auth.currentUser()?.name ?? ''));

  ngOnInit(): void {
    this.open.set(this.startOpen());
    this.load();
    this.realtime.events$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(event => {
      if (event.type === 'MESSAGE' || event.type === 'READ') this.load();
    });
  }

  load(): void {
    this.messaging.list().subscribe({ next: list => this.conversations.set(list), error: () => undefined });
  }

  nameOf(c: Conversation): string {
    return otherName(c, this.auth.userId()) ?? this.translate.instant('MESSAGES.SOMEONE');
  }

  today(value: string): boolean {
    return isToday(value);
  }

  initialsOf(name: string): string {
    return name.split(/\s+/).filter(Boolean).map(w => w[0]).join('').toUpperCase().slice(0, 2) || 'K';
  }
}
