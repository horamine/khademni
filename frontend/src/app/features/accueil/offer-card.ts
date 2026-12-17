import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { Offer } from '../../core/models/social.model';
import { ProfileService } from '../../core/services/profile.service';
import { SocialService } from '../../core/services/social.service';
import { ThemeService } from '../../core/services/theme.service';
import { FreelancerAvatarComponent } from '../../shared/components/freelancer-avatar/freelancer-avatar';
import { AmountPipe } from '../../shared/pipes/amount.pipe';
import { LocalizedPipe } from '../../shared/pipes/localized.pipe';
import { IconeComponent } from '../../shared/gravure/icone';

/** Background of the thumbnail when the member has no capture yet: one tone per métier. */
const TONES = ['#2340A8', '#8A4B2A', '#0E1530', '#4C6B3C', '#9A5B12', '#1E2A55'];

/**
 * A card of « Offres des membres »: the thumbnail cut as a door of Sidi Bou Saïd, the heart that keeps
 * the offer (signed in, not one's own), member and level, « Je … », rating with its number of reviews,
 * « À partir de X DT » and « Contacter » (« Rejoindre Khademni » for a visitor).
 */
@Component({
  selector: 'app-offer-card',
  standalone: true,
  imports: [RouterLink, TranslateModule, FreelancerAvatarComponent, AmountPipe, LocalizedPipe, IconeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let o = offer();
    <article class="offer">
      <div class="porte">
      <a class="thumb" [routerLink]="['/freelancers', o.freelancer.id]" tabindex="-1" aria-hidden="true">
        @if (image() && !imageFailed()) {
          <img [src]="image()" alt="" loading="lazy" (error)="imageFailed.set(true)" />
        } @else {
          <svg viewBox="0 0 300 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
            <rect width="300" height="180" [attr.fill]="tone()" />
            <circle cx="150" cy="84" r="44" fill="none" stroke="#FAF6EF" stroke-width="5" opacity="0.9" />
            <text x="150" y="99" text-anchor="middle" fill="#FAF6EF" font-family="Unbounded, sans-serif"
              font-weight="800" font-size="40">{{ initial() }}</text>
            <rect x="96" y="146" width="108" height="5" rx="2.5" fill="#E8A320" />
          </svg>
        }
      </a>
      @if (signedIn() && !o.mine) {
        <button type="button" class="coeur" [class.garde]="o.saved" [disabled]="enCours()"
          [attr.aria-pressed]="o.saved" [attr.aria-label]="(o.saved ? 'KH.OFFRE.RETIRER' : 'KH.OFFRE.ENREGISTRER') | translate"
          (click)="basculer()">
          <kh-icone [nom]="o.saved ? 'heart' : 'heart-line'" [taille]="18" />
        </button>
      }
      </div>
      <div class="body">
        <div class="who">
          <app-freelancer-avatar [name]="o.freelancer.name" [photoUrl]="o.freelancer.photoUrl ?? null" [size]="26"
            style="--avatar-radius: 50%" />
          <a dir="auto" class="name" [routerLink]="['/freelancers', o.freelancer.id]">{{ o.freelancer.name }}</a>
          <span class="level"><kh-icone nom="seal" [taille]="16" />{{ 'PLATFORM.LEVEL.' + o.level | translate }}</span>
        </div>
        <a dir="auto" class="title" [routerLink]="['/freelancers', o.freelancer.id]">{{ o.title }}</a>
        <div class="rating">
          @if (o.ratingCount > 0 && o.ratingAverage) {
            <span class="star" aria-hidden="true">★</span>
            <b>{{ rating() }}</b>
            <span class="muted" [attr.aria-label]="'PLATFORM.REVIEWS' | translate: { count: o.ratingCount }">({{ o.ratingCount }})</span>
          } @else {
            <span class="muted">{{ 'PLATFORM.NO_REVIEW_YET' | translate }}</span>
          }
          @if (o.trade) { <span class="trade">{{ o.trade | localized:'name' }}</span> }
        </div>
        <div class="foot">
          <span class="price">{{ 'PLATFORM.FROM' | translate }} <b>{{ o.priceFrom | amount }}</b></span>
          @if (o.mine) {
            <span class="mine">{{ 'PLATFORM.YOUR_OFFER' | translate }}</span>
          } @else if (signedIn()) {
            <button type="button" class="contact" (click)="contact.emit(o.freelancer.id)">
              <kh-icone nom="message" [taille]="16" />{{ 'PLATFORM.CONTACT' | translate }}
            </button>
          } @else {
            <a class="contact" routerLink="/register">{{ 'PLATFORM.JOIN' | translate }}</a>
          }
        </div>
      </div>
    </article>
  `,
  styles: [`
    :host { display: flex; min-width: 0; }
    .offer {
      flex: 1; min-width: 0; display: flex; flex-direction: column;
      background: var(--surface); border: 1px solid var(--border); border-radius: 22px; overflow: hidden;
      box-shadow: 0 1px 1px rgba(14, 21, 48, 0.04), 0 4px 10px -4px rgba(14, 21, 48, 0.08), 0 28px 56px -28px rgba(14, 21, 48, 0.38);
    }
    .porte { position: relative; }
    /* The door of Sidi Bou Saïd: a round arch on top, the threshold square */
    .thumb { display: block; aspect-ratio: 5 / 3; clip-path: inset(10px 10px 0 10px round 120px 120px 14px 14px); }
    .thumb img, .thumb svg { width: 100%; height: 100%; object-fit: cover; display: block; background: var(--surface-2); }
    .coeur {
      position: absolute; top: 12px; inset-inline-end: 12px; width: 34px; height: 34px; padding: 0;
      border-radius: 50%; border: 0; cursor: pointer; color: var(--k-encre);
      background: rgba(255, 255, 255, 0.88); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px);
      display: inline-flex; align-items: center; justify-content: center;
      box-shadow: 0 6px 16px -8px rgba(14, 21, 48, 0.5);
    }
    .coeur.garde { color: #B3261E; }
    .coeur:disabled { cursor: progress; }
    .coeur:focus-visible { outline: 2px solid var(--k-cobalt); outline-offset: 2px; }
    .body { padding: 14px 16px 16px; display: flex; flex-direction: column; gap: 8px; flex: 1; }
    .who { display: flex; align-items: center; gap: 8px; min-width: 0; }
    .name { font-size: 13px; font-weight: 600; color: var(--text); text-decoration: none;
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .level { margin-inline-start: auto; flex: none; display: inline-flex; align-items: center; gap: 4px;
      color: var(--primary); font-size: 12px; font-weight: 600; }
    .title { color: var(--text); text-decoration: none; font-size: 15px; line-height: 1.4; font-weight: 500; }
    .title:hover { text-decoration: underline; }
    .rating { font-size: 13px; display: flex; align-items: center; gap: 4px; flex-wrap: wrap; }
    .star { color: var(--k-safran); }
    .muted { color: var(--text-muted); }
    .trade { margin-inline-start: auto; color: var(--text-muted); font-size: 12px; }
    .foot { margin-top: auto; padding-top: 10px; border-top: 1px solid var(--border);
      display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    .price { font-size: 13px; color: var(--text-muted); }
    .price b { color: var(--text); font-size: 16px; }
    .contact { display: inline-flex; align-items: center; gap: 8px; background: none; font: inherit; cursor: pointer;
      text-decoration: none; white-space: nowrap; color: var(--primary); border: 1.5px solid var(--primary);
      border-radius: 999px; padding: 8px 14px; font-weight: 600; font-size: 13px; }
    .contact:hover { background: color-mix(in srgb, var(--primary) 8%, transparent); }
    .mine { font-size: 12px; color: var(--text-muted); }
  `]
})
export class OfferCardComponent {
  private readonly profiles = inject(ProfileService);
  private readonly theme = inject(ThemeService);
  private readonly social = inject(SocialService);

  readonly offer = input.required<Offer>();
  readonly signedIn = input(false);
  readonly contact = output<number>();
  /** The heart was given or taken back: the page updates its offers (at once, and back on an error). */
  readonly savedChange = output<{ id: number; saved: boolean }>();

  readonly enCours = signal(false);

  readonly imageFailed = signal(false);
  readonly image = computed(() => this.profiles.fileUrl(this.offer().imageUrl));
  readonly tone = computed(() => TONES[(this.offer().trade?.id ?? this.offer().id) % TONES.length]);
  readonly initial = computed(() => (this.offer().freelancer.name.trim()[0] ?? 'K').toUpperCase());
  /** 4,9 in French, ٤٫٩ or 4.9 in Arabic: one decimal, in the interface language. */
  readonly rating = computed(() => new Intl.NumberFormat(this.theme.locale(),
    { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(this.offer().ratingAverage ?? 0));

  basculer(): void {
    const { id, saved } = this.offer();
    this.enCours.set(true);
    this.savedChange.emit({ id, saved: !saved });
    this.social.saveOffer(id, !saved).subscribe({
      next: () => this.enCours.set(false),
      error: () => {
        this.enCours.set(false);
        this.savedChange.emit({ id, saved });
      }
    });
  }
}
