import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, tap } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';

/**
 * What the signed-in user already saw of the guidance (bubble tours, checklist steps),
 * kept on the server per user so that a tour is not replayed on another device.
 */
@Injectable({ providedIn: 'root' })
export class ProgressService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/api/users/me/progress`;

  /** null until loaded. */
  readonly keys = signal<ReadonlySet<string> | null>(null);
  private loading?: Observable<ReadonlySet<string>>;

  /** Loads the keys once per session; later calls reuse them. */
  load(): Observable<ReadonlySet<string>> {
    const known = this.keys();
    if (known) return of(known);
    if (!this.loading) {
      this.loading = this.http.get<string[]>(this.url).pipe(
        map(list => new Set(list) as ReadonlySet<string>),
        // Without the list, nothing is shown rather than a tour replayed every time
        catchError(() => of(new Set<string>() as ReadonlySet<string>)),
        tap(set => this.keys.set(set))
      );
    }
    return this.loading;
  }

  has(key: string): boolean {
    return this.keys()?.has(key) ?? false;
  }

  /** Marks a key as seen, at once on screen and then on the server. */
  mark(key: string): void {
    if (this.has(key)) return;
    this.keys.update(set => new Set([...(set ?? []), key]));
    this.http.put<string[]>(`${this.url}/${encodeURIComponent(key)}`, {}).subscribe({ error: () => undefined });
  }

  /** On sign-out: the next account starts from its own keys. */
  clear(): void {
    this.keys.set(null);
    this.loading = undefined;
  }
}
