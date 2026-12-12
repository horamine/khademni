import {
  ChangeDetectionStrategy, Component, DestroyRef, ElementRef, OnInit, computed, inject, signal, viewChild
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { AuthService } from '../../core/services/auth.service';
import { MESSAGE_MAX_LENGTH, MessagingService } from '../../core/services/messaging.service';
import { RealtimeService } from '../../core/services/realtime.service';
import { ChatMessage, Conversation } from '../../core/models/messaging.model';
import { Role } from '../../core/models/user.model';
import { LocalDatePipe } from '../../shared/pipes/local-date.pipe';

/**
 * Messages: conversations on the left (last message, unread count), the thread on the right.
 * On a phone, one column: the list, or the open conversation with a back link.
 * Messages are shown as plain text (Angular interpolation): HTML is never interpreted.
 */
@Component({
  selector: 'app-messages',
  standalone: true,
  imports: [FormsModule, RouterLink, MatIconModule, MatButtonModule, MatProgressSpinnerModule, TranslateModule, LocalDatePipe],
  templateUrl: './messages.html',
  styleUrl: './messages.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class MessagesComponent implements OnInit {
  private readonly messaging = inject(MessagingService);
  private readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly translate = inject(TranslateService);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly realtime = inject(RealtimeService);

  readonly maxLength = MESSAGE_MAX_LENGTH;
  readonly me = computed(() => this.auth.userId());
  readonly isFreelancer = computed(() => this.auth.role() === Role.FREELANCER);

  readonly loadingList = signal(true);
  readonly conversations = signal<Conversation[]>([]);
  readonly activeId = signal<number | null>(null);
  readonly active = computed(() => this.conversations().find(c => c.id === this.activeId()) ?? this.opened());
  /** A conversation opened by its link but not (yet) in the list. */
  private readonly opened = signal<Conversation | null>(null);

  readonly loadingThread = signal(false);
  readonly messages = signal<ChatMessage[]>([]);
  readonly hasMore = signal(false);
  readonly loadingOlder = signal(false);
  readonly sending = signal(false);
  readonly draft = signal('');
  readonly remaining = computed(() => this.maxLength - this.draft().length);
  /** The last of my messages, which shows "Lu" / "Envoyé". */
  readonly lastMineId = computed(() => {
    const mine = this.messages().filter(m => m.senderId === this.me());
    return mine.length ? mine[mine.length - 1].id : null;
  });

  private readonly scroller = viewChild<ElementRef<HTMLElement>>('scroller');

  ngOnInit(): void {
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(params => {
      const id = Number(params.get('id'));
      if (id > 0) {
        this.open(id);
      } else {
        this.activeId.set(null);
        this.messages.set([]);
      }
    });
    this.loadList();

    this.realtime.events$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(event => {
      if (event.type === 'MESSAGE') this.onMessage(event.payload);
      if (event.type === 'READ') this.onRead(event.payload.conversationId, event.payload.readerId, event.payload.readAt);
    });
    // After a lost connection: reload the list and what the open conversation missed
    this.realtime.connected$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.catchUp());
  }

  // ─── Names ───

  otherName(c: Conversation): string {
    const me = this.me();
    if (me === c.clientId) return c.freelancerName || this.someone();
    if (me === c.freelancerId) return c.clientName || this.someone();
    return `${c.clientName || this.someone()} · ${c.freelancerName || this.someone()}`;
  }

  senderLabel(m: ChatMessage, c: Conversation): string {
    if (m.senderId === this.me()) return this.translate.instant('MESSAGES.YOU');
    if (m.senderId === c.clientId) return c.clientName || this.someone();
    if (m.senderId === c.freelancerId) return firstName(c.freelancerName) || this.someone();
    return this.translate.instant('MESSAGES.KHADEMNI');
  }

  isMine(m: ChatMessage): boolean {
    return m.senderId === this.me();
  }

  /** A message from someone who is not a participant: the Khademni team. */
  isTeam(m: ChatMessage, c: Conversation): boolean {
    return !this.isMine(m) && m.senderId !== c.clientId && m.senderId !== c.freelancerId;
  }

  private someone(): string {
    return this.translate.instant('MESSAGES.SOMEONE');
  }

  // ─── Loading ───

  private loadList(): void {
    this.messaging.list().subscribe({
      next: list => {
        this.conversations.set(list);
        this.loadingList.set(false);
      },
      error: () => this.loadingList.set(false)
    });
  }

  private open(id: number): void {
    this.activeId.set(id);
    this.messages.set([]);
    this.hasMore.set(false);
    this.draft.set('');
    this.loadingThread.set(true);
    if (!this.conversations().some(c => c.id === id)) {
      this.messaging.get(id).subscribe({
        next: c => this.opened.set(c),
        error: () => this.router.navigate(['/messages'])
      });
    }
    this.messaging.history(id).subscribe({
      next: page => {
        if (this.activeId() !== id) return;
        this.messages.set(page.items);
        this.hasMore.set(page.hasMore);
        this.loadingThread.set(false);
        this.scrollToBottom();
        this.markRead(id);
      },
      error: () => this.loadingThread.set(false)
    });
  }

  loadOlder(): void {
    const id = this.activeId();
    const first = this.messages()[0];
    if (!id || !first || this.loadingOlder()) return;
    this.loadingOlder.set(true);
    const el = this.scroller()?.nativeElement;
    const before = el ? el.scrollHeight - el.scrollTop : 0;
    this.messaging.history(id, first.id).subscribe({
      next: page => {
        this.messages.update(list => mergeById([...page.items, ...list]));
        this.hasMore.set(page.hasMore);
        this.loadingOlder.set(false);
        // Keep the message the user was looking at in place
        setTimeout(() => {
          if (el) el.scrollTop = el.scrollHeight - before;
        });
      },
      error: () => this.loadingOlder.set(false)
    });
  }

  private catchUp(): void {
    this.loadList();
    const id = this.activeId();
    if (!id) return;
    const last = this.messages()[this.messages().length - 1];
    if (!last) return;
    this.messaging.after(id, last.id).subscribe(missed => {
      if (missed.length && this.activeId() === id) {
        this.messages.update(list => mergeById([...list, ...missed]));
        this.scrollToBottom();
        this.markRead(id);
      }
    });
  }

  private markRead(id: number): void {
    const conversation = this.conversations().find(c => c.id === id);
    const unread = this.messages().some(m => m.senderId !== this.me() && !m.readAt);
    if (!unread && !conversation?.unreadCount) return;
    this.messaging.markRead(id).subscribe(() => {
      this.conversations.update(list => list.map(c => (c.id === id ? { ...c, unreadCount: 0 } : c)));
      this.updateUnreadTotal();
    });
  }

  // ─── Real time ───

  private onMessage(message: ChatMessage): void {
    const mine = message.senderId === this.me();
    const isOpen = message.conversationId === this.activeId();
    if (isOpen) {
      this.messages.update(list => mergeById([...list, message]));
      this.scrollToBottom();
      if (!mine) this.markRead(message.conversationId);
    }
    const known = this.conversations().find(c => c.id === message.conversationId);
    if (!known) {
      this.loadList();
      return;
    }
    const updated: Conversation = {
      ...known,
      lastMessageAt: message.sentAt,
      lastMessagePreview: message.content,
      lastSenderId: message.senderId,
      unreadCount: known.unreadCount + (!mine && !isOpen ? 1 : 0)
    };
    this.conversations.update(list => [updated, ...list.filter(c => c.id !== updated.id)]);
    this.updateUnreadTotal();
  }

  private onRead(conversationId: number, readerId: number, readAt: string): void {
    if (conversationId !== this.activeId() || readerId === this.me()) return;
    this.messages.update(list => list.map(m => (m.senderId !== readerId && !m.readAt ? { ...m, readAt } : m)));
  }

  private updateUnreadTotal(): void {
    this.messaging.unreadTotal.set(this.conversations().reduce((sum, c) => sum + c.unreadCount, 0));
  }

  // ─── Sending ───

  onKeydown(event: KeyboardEvent): void {
    // Enter sends, Shift+Enter goes to the next line
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      this.send();
    }
  }

  send(): void {
    const id = this.activeId();
    const content = this.draft().trim();
    if (!id || !content || content.length > this.maxLength || this.sending()) return;
    this.sending.set(true);
    // Cleared right away (the WebSocket often brings the message back before the API answers)
    this.draft.set('');
    this.messaging.send(id, content).subscribe({
      next: message => {
        this.sending.set(false);
        this.onMessage(message);
      },
      // The error interceptor shows why (too long, too many messages...); the text comes back
      error: () => {
        this.sending.set(false);
        if (!this.draft()) this.draft.set(content);
      }
    });
  }

  private scrollToBottom(): void {
    setTimeout(() => {
      const el = this.scroller()?.nativeElement;
      if (el) el.scrollTop = el.scrollHeight;
    });
  }
}

function firstName(name?: string | null): string {
  return (name ?? '').trim().split(/\s+/)[0] ?? '';
}

/**
 * Messages without duplicates (a message may come both from the API and the WebSocket), by id.
 * A known read date is kept: the API answer to my own message can arrive after the
 * other person has already read it.
 */
export function mergeById(messages: ChatMessage[]): ChatMessage[] {
  const byId = new Map<number, ChatMessage>();
  for (const m of messages) {
    const previous = byId.get(m.id);
    byId.set(m.id, { ...previous, ...m, readAt: m.readAt ?? previous?.readAt ?? null });
  }
  return [...byId.values()].sort((a, b) => a.id - b.id);
}
