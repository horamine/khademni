import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router, provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { Subject } from 'rxjs';
import { NotificationBellComponent } from './notification-bell';
import { NotificationsService } from '../../../core/services/notifications.service';
import { RealtimeService } from '../../../core/services/realtime.service';
import { AppNotification, RealtimeEvent } from '../../../core/models/messaging.model';
import { environment } from '../../../../environments/environment';

const api = `${environment.apiUrl}/api/notifications`;

function notification(id: number, readAt: string | null = null): AppNotification {
  return {
    id, type: 'NEW_APPLICATION', link: '/client/projects/4', title: 'Site vitrine', actorName: 'Karim',
    createdAt: '2026-12-10T10:00:00', readAt
  };
}

function setup() {
  localStorage.setItem('auth', JSON.stringify({ token: 't', userId: 6, email: 'x@x.tn', role: 'CLIENT', name: 'X' }));
  const events = new Subject<RealtimeEvent>();
  const connections = new Subject<void>();
  TestBed.configureTestingModule({
    imports: [NotificationBellComponent],
    providers: [
      provideHttpClient(), provideHttpClientTesting(), provideRouter([]), provideTranslateService(),
      { provide: RealtimeService, useValue: { connected: signal(true), events$: events, connected$: connections } }
    ]
  });
  const service = TestBed.inject(NotificationsService);
  const http = TestBed.inject(HttpTestingController);
  service.start();
  http.expectOne(r => r.url === api).flush({ items: [notification(1), notification(2, '2026-12-10T11:00:00')], hasMore: false, unreadCount: 1 });
  const fixture = TestBed.createComponent(NotificationBellComponent);
  fixture.detectChanges();
  return { fixture, service, http, events, connections, el: fixture.nativeElement as HTMLElement };
}

describe('NotificationBellComponent', () => {
  afterEach(() => {
    TestBed.inject(NotificationsService).stop();
    TestBed.inject(HttpTestingController).verify();
    localStorage.clear();
  });

  it('shows the number of unread notifications', () => {
    const { el } = setup();
    expect(el.querySelector('.bell-count')?.textContent?.trim()).toBe('1');
  });

  it('counts a notification pushed in real time', () => {
    const { el, events, fixture, service } = setup();
    events.next({ type: 'NOTIFICATION', payload: notification(3) });
    fixture.detectChanges();
    expect(service.items()[0].id).toBe(3);
    expect(el.querySelector('.bell-count')?.textContent?.trim()).toBe('2');
  });

  it('does not count twice a refreshed « new message » notification', () => {
    const { events, service } = setup();
    events.next({ type: 'NOTIFICATION', payload: notification(1) });
    expect(service.unreadCount()).toBe(1);
    expect(service.items().length).toBe(2);
  });

  it('marks everything as read', () => {
    const { el, fixture, service, http } = setup();
    fixture.componentInstance.markAllRead(new Event('click'));
    const req = http.expectOne(`${api}/read-all`);
    expect(req.request.method).toBe('PUT');
    req.flush({ updated: 1 });
    fixture.detectChanges();
    expect(service.unreadCount()).toBe(0);
    expect(service.items().every(n => !!n.readAt)).toBe(true);
    expect(el.querySelector('.bell-count')).toBeNull();
  });

  it('opens the linked page and marks the notification as read', async () => {
    const { fixture, http, service } = setup();
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    fixture.componentInstance.open(service.items()[0]);
    http.expectOne(`${api}/1/read`).flush(notification(1, '2026-12-10T12:00:00'));
    expect(navigate).toHaveBeenCalledWith('/client/projects/4');
    expect(service.unreadCount()).toBe(0);
  });

  it('reloads after a reconnection', () => {
    const { connections, http, service } = setup();
    connections.next();
    http.expectOne(r => r.url === api).flush({ items: [notification(9)], hasMore: false, unreadCount: 5 });
    expect(service.unreadCount()).toBe(5);
    expect(service.items().map(n => n.id)).toEqual([9]);
  });

  it('writes the text of each type with the title and the name', () => {
    const { fixture, service } = setup();
    expect(fixture.componentInstance.text(service.items()[0])).toBe('NOTIFICATIONS.TYPES.NEW_APPLICATION');
  });
});
