import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { TranslateModule } from '@ngx-translate/core';
import { Arrival, PortNews } from '../../core/models/escale.model';
import { ThemeService } from '../../core/services/theme.service';
import { LocalizedPipe } from '../../shared/pipes/localized.pipe';
import { LocalDatePipe } from '../../shared/pipes/local-date.pipe';
import { FreelancerAvatarComponent } from '../../shared/components/freelancer-avatar/freelancer-avatar';

/**
 * A piece of news from the port: a promotion opens, a new métier, a partner; or
 * « Arrivés au port », the portraits of the new members of a promotion (never their number).
 */
@Component({
  selector: 'app-port-news',
  standalone: true,
  imports: [RouterLink, MatIconModule, TranslateModule, LocalizedPipe, LocalDatePipe, FreelancerAvatarComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let n = news();
    <article class="news" [attr.data-news]="n.kind">
      <p class="kicker"><mat-icon aria-hidden="true">{{ icon() }}</mat-icon>{{ 'ESCALES.NEWS.KIND.' + n.kind | translate }}</p>
      @if (n.kind === 'ARRIVEES') {
        <h2 class="title">{{ 'ESCALES.NEWS.ARRIVALS_TITLE' | translate: { name: n.promotion } }}</h2>
      } @else {
        <h2 class="title" dir="auto">{{ n | localized: 'title' }}</h2>
      }
      @if (n | localized: 'text'; as text) {
        <p class="text" dir="auto">{{ text }}</p>
      }
      @if (n.arrivals?.length) {
        <ul class="arrivals">
          @for (a of n.arrivals; track a.userId) {
            <li>
              <a [routerLink]="['/freelancers', a.userId]" class="arrival">
                <app-freelancer-avatar [name]="a.name" [photoUrl]="a.photoUrl ?? null" [size]="64" />
                <span class="arrival-name" dir="auto">{{ a.name }}</span>
                <span class="arrival-meta">
                  @if (trade(a)) { <span dir="auto">{{ trade(a) }}</span> }
                  @if (a.city) { <span>{{ 'CITIES.' + a.city | translate }}</span> }
                </span>
              </a>
            </li>
          }
        </ul>
      }
      <footer class="foot">
        <time [attr.datetime]="n.createdAt">{{ n.createdAt | localDate: 'long' }}</time>
        @if (n.link) {
          @if (internal()) {
            <a class="see" [routerLink]="n.link">{{ 'ESCALES.NEWS.SEE' | translate }}<mat-icon class="k-flip-rtl">arrow_forward</mat-icon></a>
          } @else {
            <a class="see" [href]="n.link" target="_blank" rel="noopener noreferrer nofollow">{{ 'ESCALES.NEWS.SEE' | translate }}<mat-icon class="k-flip-rtl">north_east</mat-icon></a>
          }
        }
        <ng-content />
      </footer>
    </article>
  `,
  styles: [`
    :host { display: block; }
    .news { padding: 26px 32px; border-radius: var(--radius-lg); background: var(--k-encre); color: var(--k-creme); }
    .kicker { display: flex; align-items: center; gap: 8px; margin: 0 0 10px; color: var(--k-safran); font-weight: 600; font-size: 14px; }
    .kicker mat-icon { font-size: 20px; width: 20px; height: 20px; }
    .title { margin: 0; font-family: var(--font-display); font-weight: 700; font-size: 22px; line-height: 1.25;
      letter-spacing: calc(-0.025em * var(--k-track)); }
    .text { margin: 10px 0 0; color: #D9D3C7; line-height: 1.65; white-space: pre-line; overflow-wrap: anywhere; }
    .arrivals { list-style: none; margin: 20px 0 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(120px, 1fr)); gap: 18px 12px; }
    .arrival { --avatar-radius: 50%; display: flex; flex-direction: column; align-items: center; gap: 6px; text-align: center;
      color: var(--k-creme); text-decoration: none; }
    .arrival-name { font-weight: 700; }
    .arrival-meta { display: flex; flex-direction: column; font-size: 13px; color: #A9AEC0; }
    .foot { display: flex; align-items: center; gap: 16px; flex-wrap: wrap; margin-top: 18px; font-size: 14px; color: #A9AEC0; }
    .see { display: inline-flex; align-items: center; gap: 4px; color: var(--k-safran); font-weight: 600; text-decoration: none; }
    .see mat-icon { font-size: 18px; width: 18px; height: 18px; }
    @media (max-width: 700px) { .news { padding: 20px 18px; } .title { font-size: 19px; } }
  `]
})
export class PortNewsComponent {
  private readonly theme = inject(ThemeService);
  readonly news = input.required<PortNews>();

  readonly internal = computed(() => (this.news().link ?? '').startsWith('/'));
  readonly icon = computed(() => ({ PROMOTION: 'flag', METIER: 'handyman', PARTENAIRE: 'handshake', ARRIVEES: 'anchor' })[this.news().kind]);

  trade(a: Arrival): string {
    return (this.theme.lang() === 'ar' ? a.tradeAr || a.tradeFr : a.tradeFr) ?? '';
  }
}
