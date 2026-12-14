import { Injectable, inject, signal } from '@angular/core';
import { Observable, Subject } from 'rxjs';
import type { IMessage, StompConfig, StompSubscription } from '@stomp/stompjs';
import { environment } from '../../../environments/environment';
import { RealtimeEvent } from '../models/messaging.model';
import { AuthService } from './auth.service';

/** The part of the STOMP client used here (a fake one in tests). */
export interface StompLike {
  connectHeaders: Record<string, string>;
  activate(): void;
  deactivate(): Promise<void> | void;
  subscribe(destination: string, callback: (message: IMessage) => void): StompSubscription;
}

export type StompFactory = (config: StompConfig) => Promise<StompLike>;

/** The real client, loaded on demand so that @stomp/stompjs stays out of the initial bundle. */
const loadStomp: StompFactory = async (config) => {
  const { Client } = await import('@stomp/stompjs');
  return new Client(config);
};

/**
 * WebSocket address. With an API on another origin (http://localhost:8080) it is ws://localhost:8080/ws;
 * with an API on the same origin (apiUrl = '', served through nginx or the dev proxy) it is
 * ws(s)://<current host>/ws.
 */
export function websocketUrl(apiUrl: string, location: Pick<Location, 'protocol' | 'host'> = window.location): string {
  if (!apiUrl) {
    return `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`;
  }
  return apiUrl.replace(/^http/, 'ws').replace(/\/$/, '') + '/ws';
}

export const EVENTS_QUEUE = '/user/queue/events';

/**
 * One STOMP connection per signed-in user, through the gateway, authenticated with the JWT
 * (sent in the CONNECT frame: browsers cannot add headers to the WebSocket handshake).
 * - events$: what the server pushes (MESSAGE, READ, NOTIFICATION);
 * - connected$: fires on every (re)connection, so that pages reload what they missed;
 * - when the connection drops, the client retries every 3 seconds.
 */
@Injectable({ providedIn: 'root' })
export class RealtimeService {
  private readonly auth = inject(AuthService);

  readonly connected = signal(false);
  private readonly events = new Subject<RealtimeEvent>();
  private readonly connections = new Subject<void>();
  readonly events$: Observable<RealtimeEvent> = this.events.asObservable();
  readonly connected$: Observable<void> = this.connections.asObservable();

  /** Replaced in tests. */
  factory: StompFactory = loadStomp;
  private client: StompLike | null = null;
  private starting = false;

  async start(): Promise<void> {
    if (this.client || this.starting || !this.auth.getToken()) return;
    this.starting = true;
    try {
      const client = await this.factory({
        brokerURL: websocketUrl(environment.apiUrl),
        reconnectDelay: 3000,
        heartbeatIncoming: 10000,
        heartbeatOutgoing: 10000,
        // Read again before each attempt: the token may have changed since the last one
        beforeConnect: () => {
          if (this.client) {
            this.client.connectHeaders = { Authorization: `Bearer ${this.auth.getToken() ?? ''}` };
          }
        },
        onConnect: () => this.onConnect(),
        onWebSocketClose: () => this.connected.set(false),
        onStompError: () => this.connected.set(false)
      });
      if (!this.auth.getToken()) return; // signed out while the library was loading
      this.client = client;
      client.activate();
    } finally {
      this.starting = false;
    }
  }

  stop(): void {
    const client = this.client;
    this.client = null;
    this.connected.set(false);
    void client?.deactivate();
  }

  /** Called by the STOMP client once connected, and again after each reconnection. */
  private onConnect(): void {
    this.client?.subscribe(EVENTS_QUEUE, (message) => {
      try {
        this.events.next(JSON.parse(message.body) as RealtimeEvent);
      } catch {
        // A malformed frame is ignored
      }
    });
    this.connected.set(true);
    this.connections.next();
  }
}
