import { Injectable, inject, signal } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ChatMessage, Conversation, MessagePage } from '../models/messaging.model';

export const MESSAGE_MAX_LENGTH = 2000;

@Injectable({ providedIn: 'root' })
export class MessagingService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/api/conversations`;

  /** Unread messages in all conversations (badge of the "Messages" menu item). */
  readonly unreadTotal = signal(0);

  list(): Observable<Conversation[]> {
    return this.http.get<Conversation[]>(this.url).pipe(
      tap(conversations => this.unreadTotal.set(conversations.reduce((sum, c) => sum + (c.unreadCount ?? 0), 0)))
    );
  }

  get(id: number): Observable<Conversation> {
    return this.http.get<Conversation>(`${this.url}/${id}`);
  }

  /** The conversation of an application (or of the contract made from it). */
  openForApplication(applicationId: number): Observable<Conversation> {
    return this.http.post<Conversation>(`${this.url}/application/${applicationId}`, {});
  }

  /** « Contacter » / « Envoyer un message »: the direct conversation with a member (opened if needed). */
  openDirect(userId: number): Observable<Conversation> {
    return this.http.post<Conversation>(`${this.url}/direct/${userId}`, {});
  }

  /** Latest messages, or those before a message id; oldest first. */
  history(conversationId: number, before?: number): Observable<MessagePage> {
    let params = new HttpParams();
    if (before) params = params.set('before', before);
    return this.http.get<MessagePage>(`${this.url}/${conversationId}/messages`, { params });
  }

  /** Messages sent after a message id: what was missed while the connection was down. */
  after(conversationId: number, messageId: number): Observable<ChatMessage[]> {
    return this.http.get<ChatMessage[]>(`${this.url}/${conversationId}/messages/after/${messageId}`);
  }

  send(conversationId: number, content: string): Observable<ChatMessage> {
    return this.http.post<ChatMessage>(`${this.url}/${conversationId}/messages`, { content });
  }

  markRead(conversationId: number): Observable<{ updated: number }> {
    return this.http.put<{ updated: number }>(`${this.url}/${conversationId}/read`, {});
  }
}
