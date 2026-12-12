import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, Subscription, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AppNotification, NotificationPage } from '../models/messaging.model';
import { RealtimeService } from './realtime.service';

const PAGE_SIZE = 10;

/**
 * Notifications of the signed-in user (bell of the top bar): loaded once, then
 * kept up to date by the WebSocket, and reloaded after each reconnection.
 */
@Injectable({ providedIn: 'root' })
export class NotificationsService {
  private readonly http = inject(HttpClient);
  private readonly realtime = inject(RealtimeService);
  private readonly url = `${environment.apiUrl}/api/notifications`;

  readonly items = signal<AppNotification[]>([]);
  readonly unreadCount = signal(0);
  readonly hasMore = signal(false);
  private page = 0;
  private subscriptions: Subscription | null = null;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.stop());
  }

  /** Starts following the notifications of the signed-in user. */
  start(): void {
    if (this.subscriptions) return;
    this.subscriptions = new Subscription();
    this.subscriptions.add(this.realtime.connected$.subscribe(() => this.reload()));
    this.subscriptions.add(this.realtime.events$.subscribe(event => {
      if (event.type === 'NOTIFICATION') this.upsert(event.payload);
    }));
    this.reload();
  }

  stop(): void {
    this.subscriptions?.unsubscribe();
    this.subscriptions = null;
    this.items.set([]);
    this.unreadCount.set(0);
    this.hasMore.set(false);
  }

  reload(): void {
    this.page = 0;
    this.fetch(0).subscribe(p => this.items.set(p.items));
  }

  loadMore(): void {
    this.fetch(this.page + 1).subscribe(p => {
      this.page++;
      const known = new Set(this.items().map(n => n.id));
      this.items.update(list => [...list, ...p.items.filter(n => !known.has(n.id))]);
    });
  }

  markRead(notification: AppNotification): Observable<AppNotification> {
    return this.http.put<AppNotification>(`${this.url}/${notification.id}/read`, {}).pipe(
      tap(updated => {
        if (!notification.readAt) this.unreadCount.update(c => Math.max(0, c - 1));
        this.items.update(list => list.map(n => (n.id === updated.id ? updated : n)));
      })
    );
  }

  markAllRead(): void {
    this.http.put<{ updated: number }>(`${this.url}/read-all`, {}).subscribe(() => {
      const now = new Date().toISOString();
      this.items.update(list => list.map(n => (n.readAt ? n : { ...n, readAt: now })));
      this.unreadCount.set(0);
    });
  }

  /** A pushed notification: new, or a refreshed "new message" one moving back to the top. */
  private upsert(notification: AppNotification): void {
    const previous = this.items().find(n => n.id === notification.id);
    this.items.update(list => [notification, ...list.filter(n => n.id !== notification.id)]);
    if (!notification.readAt && (!previous || previous.readAt)) {
      this.unreadCount.update(c => c + 1);
    }
  }

  private fetch(page: number): Observable<NotificationPage> {
    const params = new HttpParams().set('page', page).set('size', PAGE_SIZE);
    return this.http.get<NotificationPage>(this.url, { params }).pipe(
      tap(p => {
        this.unreadCount.set(p.unreadCount);
        this.hasMore.set(p.hasMore);
      })
    );
  }
}
