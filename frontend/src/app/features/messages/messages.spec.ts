import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { BehaviorSubject, Subject } from 'rxjs';
import { MessagesComponent, mergeById } from './messages';
import { RealtimeService } from '../../core/services/realtime.service';
import { ChatMessage, Conversation, RealtimeEvent } from '../../core/models/messaging.model';
import { environment } from '../../../environments/environment';

const api = `${environment.apiUrl}/api/conversations`;
const CLIENT = 6;
const FREELANCER = 7;

const conversation: Conversation = {
  id: 5, projectId: 4, projectTitle: 'Site vitrine', applicationId: 10, contractId: null,
  clientId: CLIENT, clientName: 'Dar Sfax', freelancerId: FREELANCER, freelancerName: 'Karim Ben Ali',
  lastMessageAt: '2026-12-10T10:00:00', lastMessagePreview: 'Bonjour', lastSenderId: FREELANCER, unreadCount: 2
};

function message(id: number, senderId: number, content: string, readAt: string | null = null): ChatMessage {
  return { id, conversationId: 5, senderId, content, sentAt: '2026-12-10T10:0' + (id % 10) + ':00', readAt };
}

function setup(userId = CLIENT, role = 'CLIENT', conversationId: string | null = '5') {
  localStorage.setItem('auth', JSON.stringify({ token: 't', userId, email: 'x@x.tn', role, name: 'X' }));
  const events = new Subject<RealtimeEvent>();
  const connections = new Subject<void>();
  const params = new BehaviorSubject(convertToParamMap(conversationId ? { id: conversationId } : {}));
  TestBed.configureTestingModule({
    imports: [MessagesComponent],
    providers: [
      provideHttpClient(), provideHttpClientTesting(), provideRouter([]), provideTranslateService(),
      { provide: ActivatedRoute, useValue: { paramMap: params } },
      { provide: RealtimeService, useValue: { connected: signal(true), events$: events, connected$: connections } }
    ]
  });
  const fixture = TestBed.createComponent(MessagesComponent);
  fixture.detectChanges();
  const http = TestBed.inject(HttpTestingController);
  return { fixture, http, events, connections, el: fixture.nativeElement as HTMLElement };
}

/** Opens conversation 5 with two messages from the freelancer. */
function openConversation(ctx: ReturnType<typeof setup>, items: ChatMessage[]) {
  ctx.http.expectOne(`${api}/5`).flush(conversation);
  ctx.http.expectOne(`${api}/5/messages`).flush({ items, hasMore: false });
  ctx.http.expectOne(api).flush([conversation]);
  ctx.fixture.detectChanges();
}

describe('MessagesComponent', () => {
  afterEach(() => {
    localStorage.clear();
    TestBed.inject(HttpTestingController).verify();
  });

  it('lists the conversations with the other person, the last message and the unread count', () => {
    const ctx = setup(CLIENT, 'CLIENT', null);
    ctx.http.expectOne(api).flush([conversation]);
    ctx.fixture.detectChanges();
    const item = ctx.el.querySelector('.conv-item')!;
    expect(item.textContent).toContain('Karim Ben Ali');
    expect(item.textContent).toContain('Site vitrine');
    expect(item.textContent).toContain('Bonjour');
    expect(item.querySelector('.conv-badge')?.textContent?.trim()).toBe('2');
  });

  it('shows the thread: my messages as « Toi », the other one by name, and marks them as read', () => {
    const ctx = setup();
    openConversation(ctx, [message(1, FREELANCER, 'Bonjour'), message(2, CLIENT, 'Bienvenue')]);
    ctx.http.expectOne(`${api}/5/read`).flush({ updated: 1 });
    ctx.fixture.detectChanges();

    const rows = ctx.el.querySelectorAll('.msg');
    expect(rows.length).toBe(2);
    expect(rows[0].classList).not.toContain('mine');
    expect(rows[0].querySelector('.msg-who')?.textContent).toContain('Karim');
    expect(rows[1].classList).toContain('mine');
    expect(rows[1].querySelector('.msg-who')?.textContent).toContain('MESSAGES.YOU');
    expect(ctx.el.querySelector('.conv-badge')).toBeNull();
  });

  it('shows HTML as plain text, never as markup', () => {
    const ctx = setup();
    openConversation(ctx, [message(1, CLIENT, '<img src=x onerror="alert(1)"><b>gras</b>')]);
    const text = ctx.el.querySelector('.msg-text')!;
    expect(text.querySelector('img')).toBeNull();
    expect(text.querySelector('b')).toBeNull();
    expect(text.textContent).toContain('<img src=x onerror="alert(1)"><b>gras</b>');
  });

  it('adds a message pushed in real time and marks it as read', () => {
    const ctx = setup();
    openConversation(ctx, [message(1, CLIENT, 'Bienvenue')]);
    ctx.events.next({ type: 'MESSAGE', payload: message(3, FREELANCER, 'Merci, je commence lundi') });
    ctx.http.expectOne(`${api}/5/read`).flush({ updated: 1 });
    ctx.fixture.detectChanges();
    expect(ctx.el.textContent).toContain('Merci, je commence lundi');
    expect(ctx.el.querySelectorAll('.msg').length).toBe(2);
  });

  it('shows « Lu » when the other person reads my last message', () => {
    const ctx = setup();
    openConversation(ctx, [message(1, CLIENT, 'Bienvenue')]);
    expect(ctx.el.querySelector('.msg.mine .msg-meta')?.textContent).toContain('MESSAGES.SENT');
    ctx.events.next({ type: 'READ', payload: { conversationId: 5, readerId: FREELANCER, readAt: '2026-12-10T11:00:00' } });
    ctx.fixture.detectChanges();
    expect(ctx.el.querySelector('.msg.mine .msg-meta')?.textContent).toContain('MESSAGES.READ');
  });

  it('reloads the messages missed while the connection was down', () => {
    const ctx = setup();
    openConversation(ctx, [message(1, CLIENT, 'Bienvenue')]);
    ctx.connections.next();
    ctx.http.expectOne(api).flush([conversation]);
    ctx.http.expectOne(`${api}/5/messages/after/1`).flush([message(4, FREELANCER, 'Tu es là ?')]);
    ctx.http.expectOne(`${api}/5/read`).flush({ updated: 1 });
    ctx.fixture.detectChanges();
    expect(ctx.el.textContent).toContain('Tu es là ?');
  });

  it('sends the message and clears the field; keeps it when the server refuses', () => {
    const ctx = setup();
    openConversation(ctx, [message(1, CLIENT, 'Bienvenue')]);
    const component = ctx.fixture.componentInstance;

    component.draft.set('  Pouvez-vous commencer lundi ?  ');
    component.send();
    const req = ctx.http.expectOne(`${api}/5/messages`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ content: 'Pouvez-vous commencer lundi ?' });
    req.flush(message(2, CLIENT, 'Pouvez-vous commencer lundi ?'));
    expect(component.draft()).toBe('');
    expect(component.messages().length).toBe(2);

    component.draft.set('Encore un');
    component.send();
    ctx.http.expectOne(`${api}/5/messages`).flush(
      { code: 'MESSAGE_RATE_LIMITED' }, { status: 429, statusText: 'Too Many Requests' });
    expect(component.draft()).toBe('Encore un');
  });

  it('does not send an empty or too long message', () => {
    const ctx = setup();
    openConversation(ctx, [message(1, CLIENT, 'Bienvenue')]);
    const component = ctx.fixture.componentInstance;
    component.draft.set('   ');
    component.send();
    component.draft.set('a'.repeat(2001));
    component.send();
    ctx.http.expectNone(`${api}/5/messages`);
  });

});

describe('mergeById', () => {
  it('merges messages by id without duplicates', () => {
    const merged = mergeById([message(2, CLIENT, 'b'), message(1, CLIENT, 'a'), message(2, CLIENT, 'b')]);
    expect(merged.map(m => m.id)).toEqual([1, 2]);
  });

  it('keeps the read date when a late copy of the message has none', () => {
    const merged = mergeById([message(1, CLIENT, 'a', '2026-12-10T11:00:00'), message(1, CLIENT, 'a', null)]);
    expect(merged[0].readAt).toBe('2026-12-10T11:00:00');
  });
});
