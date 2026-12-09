import { Component, Input, Output, EventEmitter, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { TranslateModule } from '@ngx-translate/core';
import { ThemeService } from '../../../core/services/theme.service';

/**
 * Five stars. Read-only, they are a single image with a spoken summary.
 * Editable, each star is a real button: reachable with Tab, chosen with Enter or Space,
 * announced as "N étoiles sur 5" with aria-pressed on the current score.
 */
@Component({
  selector: 'app-rating-stars',
  standalone: true,
  imports: [CommonModule, MatIconModule, TranslateModule],
  template: `
    @if (readonly) {
      <div class="stars-row" role="img"
           [attr.aria-label]="'RATING.SUMMARY' | translate: { score: roundedScore }">
        @for (star of stars; track star) {
          <mat-icon class="star-icon" [class.filled]="star <= (score || 0)" aria-hidden="true">
            {{ star <= (score || 0) ? 'star' : 'star_border' }}
          </mat-icon>
        }
      </div>
    } @else {
      <div class="stars-row" role="group" [attr.aria-label]="'RATING.LABEL' | translate">
        @for (star of stars; track star) {
          <button type="button" class="star-button"
                  [attr.aria-label]="(star === 1 ? 'RATING.STAR_ONE' : 'RATING.STAR_MANY') | translate: { n: star }"
                  [attr.aria-pressed]="star === score"
                  (click)="onStarClick(star)">
            <mat-icon class="star-icon interactive" [class.filled]="star <= (score || 0)" aria-hidden="true">
              {{ star <= (score || 0) ? 'star' : 'star_border' }}
            </mat-icon>
          </button>
        }
      </div>
    }
  `,
  styles: [`
    .stars-row { display: flex; align-items: center; gap: 2px; }
    .star-icon { color: #ccc; font-size: 22px; width: 22px; height: 22px; transition: color 0.15s; }
    .star-icon.filled { color: #FDCB6E; }
    .star-button {
      display: inline-flex; align-items: center; justify-content: center;
      padding: 2px; margin: 0; border: none; border-radius: 4px;
      background: transparent; cursor: pointer;
    }
    .star-button:hover .star-icon { color: #e0a800; }
    .star-button:focus-visible { outline: 2px solid var(--primary-color, #FF6B35); outline-offset: 1px; }
  `]
})
export class RatingStarsComponent {
  @Input() score: number | null = null;
  @Input() readonly: boolean = true;
  @Output() scoreChange = new EventEmitter<number>();

  readonly stars = [1, 2, 3, 4, 5];

  private readonly theme = inject(ThemeService);

  /** The score with one decimal, written the way the active language writes it (4,5 in French). */
  get roundedScore(): string {
    const locale = this.theme.lang() === 'ar' ? 'ar-TN' : 'fr-FR';
    return new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(this.score || 0);
  }

  onStarClick(star: number): void {
    if (!this.readonly) {
      this.scoreChange.emit(star);
    }
  }
}
