import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, of } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';
import { ProfileService } from './profile.service';
import { ProfileCompletion } from '../models/profile.model';
import { PORTFOLIO_THRESHOLD } from '../onboarding/start-checklist';

/**
 * Completion of the signed-in freelancer's portfolio, shared by the "Ce qui te manque"
 * banner, the start checklist and the portfolio page (which refreshes it after each change).
 */
@Injectable({ providedIn: 'root' })
export class PortfolioStatusService {
  private readonly profiles = inject(ProfileService);
  private userId: number | null = null;

  /** null until loaded (or for other roles). */
  readonly completion = signal<ProfileCompletion | null>(null);
  /** Under 80 %: the banner shows what is missing on every page. */
  readonly belowThreshold = computed(() => {
    const c = this.completion();
    return !!c && c.percent < (c.threshold ?? PORTFOLIO_THRESHOLD);
  });

  load(userId: number): Observable<ProfileCompletion | null> {
    this.userId = userId;
    return this.profiles.completion(userId).pipe(
      tap(c => this.completion.set(c)),
      catchError(() => of(null))
    );
  }

  /** After a change of the portfolio. */
  refresh(): void {
    if (this.userId) this.load(this.userId).subscribe();
  }

  set(completion: ProfileCompletion): void {
    this.completion.set(completion);
  }

  clear(): void {
    this.userId = null;
    this.completion.set(null);
  }
}
