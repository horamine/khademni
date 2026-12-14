import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import type { IMessage, StompConfig } from '@stomp/stompjs';
import { EVENTS_QUEUE, RealtimeService, StompLike, websocketUrl } from './realtime.service';
import { RealtimeEvent } from '../models/messaging.model';

/** A STOMP client that the test drives by hand. */
class FakeStomp implements StompLike {
  connectHeaders: Record<string, string> = {};
  activated = false;
  deactivated = false;
  subscriptions: { destination: string; callback: (m: IMessage) => void }[] = [];
  constructor(readonly config: StompConfig) {}
  activate(): void { this.activated = true; }
  deactivate(): void { this.deactivated = true; }
  subscribe(destination: string, callback: (m: IMessage) => void) {
    this.subscriptions.push({ destination, callback });
    return { id: String(this.subscriptions.length), unsubscribe: () => undefined };
  }
  /** What the library does on each (re)connection. */
  connect(): void {
    (this.config.beforeConnect as unknown as (c: unknown) => void)?.(this);
    (this.config.onConnect as unknown as () => void)?.();
  }
  drop(): void {
    (this.config.onWebSocketClose as unknown as () => void)?.();
  }
  push(event: RealtimeEvent): void {
    this.subscriptions.forEach(s => s.callback({ body: JSON.stringify(event) } as IMessage));
  }
}

function setup(signedIn = true) {
  localStorage.clear();
  if (signedIn) {
    localStorage.setItem('auth', JSON.stringify({ token: 'jeton-abc', userId: 7, email: 'x@x.tn', role: 'FREELANCER', name: 'X' }));
  }
  TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient()] });
  const service = TestBed.inject(RealtimeService);
  let fake: FakeStomp | null = null;
  service.factory = async (config) => (fake = new FakeStomp(config));
  return { service, client: () => fake! };
}

describe('RealtimeService', () => {
  afterEach(() => localStorage.clear());

  it('goes through the gateway: http → ws, /ws', () => {
    expect(websocketUrl('http://localhost:8080')).toBe('ws://localhost:8080/ws');
    expect(websocketUrl('https://api.khademni.com/')).toBe('wss://api.khademni.com/ws');
    // Same origin (Docker nginx or the dev proxy): the current host, ws or wss.
    expect(websocketUrl('', { protocol: 'http:', host: 'localhost:4200' })).toBe('ws://localhost:4200/ws');
    expect(websocketUrl('', { protocol: 'https:', host: 'khademni.tn' })).toBe('wss://khademni.tn/ws');
  });

  it('connects with the JWT in the STOMP CONNECT frame and retries when the connection drops', async () => {
    const { service, client } = setup();
    await service.start();
    expect(client().activated).toBe(true);
    expect(client().config.brokerURL).toBe('ws://localhost:8080/ws');
    expect(client().config.reconnectDelay).toBeGreaterThan(0);
    client().connect();
    expect(client().connectHeaders['Authorization']).toBe('Bearer jeton-abc');
  });

  it('listens to its own queue only and forwards the events', async () => {
    const { service, client } = setup();
    const received: RealtimeEvent[] = [];
    service.events$.subscribe(e => received.push(e));
    await service.start();
    client().connect();
    expect(client().subscriptions.map(s => s.destination)).toEqual([EVENTS_QUEUE]);
    client().push({ type: 'READ', payload: { conversationId: 5, readerId: 6, readAt: '2026-12-10T10:00:00' } });
    expect(received.length).toBe(1);
    expect(received[0].type).toBe('READ');
  });

  it('announces every reconnection so that pages reload what they missed', async () => {
    const { service, client } = setup();
    let connections = 0;
    service.connected$.subscribe(() => connections++);
    await service.start();
    client().connect();
    expect(service.connected()).toBe(true);
    client().drop();
    expect(service.connected()).toBe(false);
    client().connect();
    expect(connections).toBe(2);
    expect(service.connected()).toBe(true);
  });

  it('does not connect without a session, and disconnects on stop', async () => {
    const signedOut = setup(false);
    await signedOut.service.start();
    expect(signedOut.client()).toBeNull();

    TestBed.resetTestingModule();
    const { service, client } = setup();
    await service.start();
    service.stop();
    expect(client().deactivated).toBe(true);
    expect(service.connected()).toBe(false);
  });
});
