import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { Escale } from '../../../core/models/escale.model';
import { EscaleService } from '../../../core/services/escale.service';
import { ThemeService } from '../../../core/services/theme.service';
import { LocalDatePipe } from '../../pipes/local-date.pipe';
import { FreelancerAvatarComponent } from '../freelancer-avatar/freelancer-avatar';

/**
 * One escale, told in large: the engraving at the top, the author (photo, métier, city,
 * promotion), the three fixed parts and the image. The texts are shown as text
 * (interpolation), never as HTML. Actions of the page come in the footer (ng-content).
 */
@Component({
  selector: 'app-escale-story',
  standalone: true,
  imports: [RouterLink, TranslateModule, LocalDatePipe, FreelancerAvatarComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let e = escale();
    <article class="escale" [class.compact]="compact()" [attr.data-escale]="e.id" [attr.aria-labelledby]="'escale-' + e.id">
      <figure class="gravure" dir="ltr">
        <img src="assets/illustrations/etape-3-mission.svg" width="320" height="280" alt="" />
        <figcaption class="k-hand">{{ 'ESCALES.GRAVURE_NOTE' | translate }}</figcaption>
      </figure>

      @if (e.hidden) {
        <p class="featured-mark hidden-mark">{{ 'ESCALES.HIDDEN' | translate }}</p>
      } @else if (e.featured && showFeatured()) {
        <p class="featured-mark">{{ 'ESCALES.FEATURED' | translate }}</p>
      }

      <header class="author">
        <a [routerLink]="['/freelancers', e.author.id]" class="author-photo" [attr.aria-label]="e.author.name">
          <app-freelancer-avatar [name]="e.author.name || '?'" [photoUrl]="e.author.photoUrl ?? null" [size]="56" />
        </a>
        <div class="author-text">
          <a [routerLink]="['/freelancers', e.author.id]" class="author-name" dir="auto">{{ e.author.name }}</a>
          <span class="author-meta">
            @if (trade()) { <span dir="auto">{{ trade() }}</span> }
            @if (e.author.city) { <span>{{ 'CITIES.' + e.author.city | translate }}</span> }
          </span>
          <span class="author-promo">
            @if (e.author.promotion) {
              {{ 'ESCALES.PROMOTION' | translate: { name: e.author.promotion } }}
            } @else if (e.author.founder) {
              {{ 'ESCALES.FOUNDER' | translate }}
            }
          </span>
        </div>
      </header>

      <div class="temps">
        <div class="temps-line request">
          <span class="temps-label">{{ 'ESCALES.PART.REQUEST' | translate }}</span>
          <h2 class="temps-text" dir="auto" [id]="'escale-' + e.id">{{ e.request }}</h2>
        </div>
        <div class="temps-line">
          <span class="temps-label">{{ 'ESCALES.PART.ANSWER' | translate }}</span>
          <p class="temps-text" dir="auto">{{ e.answer }}</p>
        </div>
        <div class="temps-line lesson">
          <span class="temps-label">{{ 'ESCALES.PART.LESSON' | translate }}</span>
          <p class="temps-text" dir="auto">{{ e.lesson }}</p>
        </div>
      </div>

      @if (imageSrc()) {
        <figure class="capture">
          <img [src]="imageSrc()" [alt]="'ESCALES.IMAGE_ALT' | translate: { name: e.author.name }" loading="lazy" />
        </figure>
      }

      <footer class="foot">
        <time [attr.datetime]="e.createdAt">{{ e.createdAt | localDate: 'long' }}</time>
        <span class="foot-actions"><ng-content /></span>
      </footer>
    </article>
  `,
  styles: [`
    :host { display: block; }
    .escale { position: relative; background: var(--surface); border: 1px solid var(--border);
      border-radius: var(--radius-lg); box-shadow: var(--shadow-card); overflow: hidden; }
    .gravure { position: relative; margin: 0; height: 150px; background: var(--k-papier); overflow: hidden; }
    .gravure img { width: 100%; height: 100%; object-fit: cover; object-position: 50% 62%; display: block; }
    .gravure figcaption { position: absolute; bottom: 8px; right: 18px; font-size: 22px; }
    .featured-mark { position: absolute; top: 14px; inset-inline-start: 18px; margin: 0; padding: 6px 14px;
      border-radius: var(--radius-pill); background: var(--k-safran); color: var(--k-encre); font-weight: 700; font-size: 13px; }
    .hidden-mark { background: var(--k-encre); color: var(--k-creme); }
    .escale:has(.hidden-mark) { opacity: .75; }
    .author { display: flex; align-items: center; gap: 14px; padding: 22px 32px 0; }
    .author-photo { --avatar-radius: 50%; display: inline-flex; margin-top: -48px; border: 4px solid var(--surface);
      border-radius: 50%; background: var(--surface); }
    .author-text { display: flex; flex-direction: column; min-width: 0; }
    .author-name { font-weight: 700; font-size: 17px; color: var(--text); text-decoration: none; }
    .author-name:hover { color: var(--k-cobalt); }
    .author-meta { display: flex; flex-wrap: wrap; gap: 0 10px; color: var(--text-muted); font-size: 14px; }
    .author-meta span + span::before { content: '·'; margin-inline-end: 10px; }
    .author-promo { font-size: 13px; color: var(--k-cobalt); font-weight: 600; }
    .temps { display: flex; flex-direction: column; gap: 18px; padding: 24px 32px 8px; }
    .temps-line { display: grid; grid-template-columns: 140px minmax(0, 1fr); gap: 16px; align-items: baseline; }
    .temps-label { font-size: 13px; font-weight: 600; color: var(--text-muted); }
    .temps-text { margin: 0; white-space: pre-line; overflow-wrap: anywhere; color: var(--text-soft); font-size: 16px; line-height: 1.7; }
    .request .temps-text { font-family: var(--font-display); font-weight: 700; font-size: 22px; line-height: 1.3;
      letter-spacing: calc(-0.025em * var(--k-track)); color: var(--text); }
    .request .temps-label { color: var(--k-cobalt); }
    .lesson .temps-text { padding-inline-start: 14px; border-inline-start: 3px solid var(--k-safran); color: var(--text); }
    .capture { margin: 16px 32px 0; border-radius: var(--radius-md); overflow: hidden; background: var(--surface-2); }
    .capture img { display: block; width: 100%; max-height: 460px; object-fit: contain; }
    .foot { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;
      padding: 18px 32px 24px; color: var(--text-muted); font-size: 14px; }
    .foot-actions { display: inline-flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .compact .temps-line { grid-template-columns: 1fr; gap: 4px; }
    @media (max-width: 700px) {
      .gravure { height: 110px; }
      .author { padding: 18px 18px 0; }
      .temps { padding: 18px 18px 4px; gap: 14px; }
      .temps-line { grid-template-columns: 1fr; gap: 4px; }
      .request .temps-text { font-size: 19px; }
      .capture { margin: 14px 18px 0; }
      .foot { padding: 14px 18px 18px; }
    }
  `]
})
export class EscaleStoryComponent {
  private readonly escales = inject(EscaleService);
  private readonly theme = inject(ThemeService);

  readonly escale = input.required<Escale>();
  /** Labels above the texts (home page, narrow columns). */
  readonly compact = input(false);
  readonly showFeatured = input(true);

  readonly imageSrc = computed(() => this.escales.fileUrl(this.escale().imageUrl));
  /** Métier of the selection in the interface language, else the job title of the profile. */
  readonly trade = computed(() => {
    const a = this.escale().author;
    const t = this.theme.lang() === 'ar' ? (a.tradeAr || a.tradeFr) : a.tradeFr;
    return t || a.jobTitle || '';
  });
}
