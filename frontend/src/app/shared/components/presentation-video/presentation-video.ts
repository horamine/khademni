import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { MatIconModule } from '@angular/material/icon';
import { TranslateModule } from '@ngx-translate/core';
import { PresentationVideo } from '../../../core/models/profile.model';
import { LocalizedPipe } from '../../pipes/localized.pipe';

/**
 * The embeddable address of a YouTube or Vimeo video, or null for any other host
 * (then the video is a plain link). Only an id made of safe characters is kept.
 */
export function embedUrl(url: string): string | null {
  const youtube = url.match(/^https:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{6,20})/);
  if (youtube) return `https://www.youtube-nocookie.com/embed/${youtube[1]}`;
  const vimeo = url.match(/^https:\/\/(?:www\.)?vimeo\.com\/(\d{4,12})/);
  if (vimeo) return `https://player.vimeo.com/video/${vimeo[1]}`;
  return null;
}

/** The short video of the admission dossier, reused on the profile. */
@Component({
  selector: 'app-presentation-video',
  standalone: true,
  imports: [MatIconModule, TranslateModule, LocalizedPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <figure class="video" data-presentation-video>
      @if (embed(); as src) {
        <div class="frame">
          <iframe [src]="src" [title]="'PORTFOLIO.VIDEO_TITLE' | translate" loading="lazy"
                  allow="encrypted-media; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>
        </div>
      } @else {
        <a class="link" [href]="video().url" target="_blank" rel="noopener noreferrer nofollow">
          <mat-icon>play_circle</mat-icon>
          <span>{{ 'PORTFOLIO.VIDEO_OPEN' | translate }}</span>
          <mat-icon class="k-flip-rtl">north_east</mat-icon>
        </a>
      }
      <figcaption>{{ 'PORTFOLIO.VIDEO_CAPTION' | translate: { criterion: (video() | localized: 'criterion') } }}</figcaption>
    </figure>
  `,
  styles: [`
    .video { margin: 0; display: flex; flex-direction: column; gap: 8px; }
    .frame { position: relative; aspect-ratio: 16 / 9; border-radius: var(--radius-md); overflow: hidden; background: var(--k-encre); }
    iframe { position: absolute; inset: 0; width: 100%; height: 100%; border: 0; }
    .link {
      display: flex; align-items: center; gap: 10px; padding: 16px; border-radius: var(--radius-md);
      background: var(--k-encre); color: var(--k-creme); text-decoration: none; font-weight: 600;
    }
    .link mat-icon:first-child { color: var(--k-safran); font-size: 32px; width: 32px; height: 32px; }
    .link span { flex: 1; }
    figcaption { font-size: 14px; color: var(--text-muted); }
  `]
})
export class PresentationVideoComponent {
  private readonly sanitizer = inject(DomSanitizer);
  readonly video = input.required<PresentationVideo>();
  /** Only a YouTube or Vimeo player address built from a checked id is trusted. */
  readonly embed = computed<SafeResourceUrl | null>(() => {
    const url = embedUrl(this.video().url);
    return url ? this.sanitizer.bypassSecurityTrustResourceUrl(url) : null;
  });
}
