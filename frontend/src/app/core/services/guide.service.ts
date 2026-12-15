import { Injectable, computed, inject, signal } from '@angular/core';
import { ProgressService } from './progress.service';
import { Tour, tourFor, tourKey } from '../onboarding/tours';

/**
 * Plays the bubble tours: automatically on the first visit of a key page (remembered on
 * the server per user), again on demand with the "?" button of the top bar.
 */
@Injectable({ providedIn: 'root' })
export class GuideService {
  private readonly progress = inject(ProgressService);

  readonly tour = signal<Tour | null>(null);
  readonly index = signal(0);
  readonly step = computed(() => this.tour()?.steps[this.index()] ?? null);
  readonly isLast = computed(() => {
    const t = this.tour();
    return !!t && this.index() >= t.steps.length - 1;
  });

  /** Called on each page: starts its tour unless this user has already seen it. */
  visit(path: string): void {
    const tour = tourFor(path);
    if (this.tour() && this.tour() !== tour) this.stop();
    if (!tour) return;
    this.progress.load().subscribe(seen => {
      if (!seen.has(tourKey(tour)) && !this.tour()) this.start(tour);
    });
  }

  /** The "?" button: the tour of this page, even if it was seen. */
  replay(path: string): boolean {
    const tour = tourFor(path);
    if (!tour) return false;
    this.start(tour);
    return true;
  }

  hasTour(path: string): boolean {
    return tourFor(path) !== null;
  }

  next(): void {
    if (this.isLast()) {
      this.finish();
    } else {
      this.index.update(i => i + 1);
    }
  }

  /** "Passer", Escape, or the last "Suivant": the tour is remembered as seen. */
  finish(): void {
    const t = this.tour();
    if (t) this.progress.mark(tourKey(t));
    this.stop();
  }

  /** Leaving the page: the tour closes without being marked, it comes back next time. */
  stop(): void {
    this.tour.set(null);
    this.index.set(0);
  }

  private start(tour: Tour): void {
    this.index.set(0);
    this.tour.set(tour);
  }
}
