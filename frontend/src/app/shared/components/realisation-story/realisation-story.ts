import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { TranslateModule } from '@ngx-translate/core';
import { MAX_CAPTURES, Realisation } from '../../../core/models/profile.model';
import { ProfileService } from '../../../core/services/profile.service';

/**
 * A realisation told in full: objective, what I did, result, screenshots and the link.
 * In edit mode (the owner's portfolio), screenshots can be added and removed.
 */
@Component({
  selector: 'app-realisation-story',
  standalone: true,
  imports: [MatIconModule, MatProgressSpinnerModule, TranslateModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let r = realisation();
    <article class="story" [attr.data-realisation]="r.id">
      <div class="captures" [class.many]="captures().length > 1">
        @for (url of captures(); track url; let i = $index) {
          <div class="capture" [class.main]="i === 0">
            <img [src]="fileUrl(url)" [alt]="'PORTFOLIO.CAPTURE_ALT' | translate: { title: r.title, n: i + 1 }" loading="lazy" />
            @if (editable()) {
              <button type="button" class="remove" (click)="removeCapture.emit(i)"
                      [attr.aria-label]="'PORTFOLIO.CAPTURE_REMOVE' | translate: { n: i + 1 }">
                <mat-icon>close</mat-icon>
              </button>
            }
          </div>
        } @empty {
          <div class="capture empty" aria-hidden="true"><mat-icon>image</mat-icon></div>
        }
        @if (editable() && captures().length < maxCaptures) {
          <label class="capture add" data-add-capture>
            <input type="file" accept="image/jpeg,image/png,image/webp" (change)="onFile($event)"
                   [disabled]="uploading()" [attr.aria-label]="'PORTFOLIO.CAPTURE_ADD' | translate" />
            @if (uploading()) { <mat-spinner diameter="20" /> } @else { <mat-icon>add_photo_alternate</mat-icon> }
            <span>{{ 'PORTFOLIO.CAPTURE_ADD' | translate }}</span>
          </label>
        }
      </div>

      <div class="text">
        <h3 dir="auto">{{ r.title }}</h3>
        <dl>
          @if (r.objective) {
            <div><dt>{{ 'PORTFOLIO.OBJECTIVE' | translate }}</dt><dd dir="auto">{{ r.objective }}</dd></div>
          }
          @if (r.description) {
            <div><dt>{{ 'PORTFOLIO.WHAT_I_DID' | translate }}</dt><dd dir="auto">{{ r.description }}</dd></div>
          }
          @if (r.result) {
            <div><dt>{{ 'PORTFOLIO.RESULT' | translate }}</dt><dd dir="auto">{{ r.result }}</dd></div>
          }
        </dl>
        @if (r.link) {
          <a class="see" [href]="r.link" target="_blank" rel="noopener noreferrer nofollow">
            {{ 'PUBLIC_PROFILE.SEE_PROJECT' | translate }}<mat-icon class="k-flip-rtl">north_east</mat-icon>
          </a>
        }
        @if (editable() && !r.contextComplete) {
          <p class="incomplete" data-incomplete>
            <mat-icon>info</mat-icon>
            {{ 'PORTFOLIO.CONTEXT_MISSING' | translate }}
            @for (part of missingParts(r); track part; let last = $last) {
              <strong>{{ 'PORTFOLIO.PART.' + part | translate }}</strong>{{ last ? '' : ', ' }}
            }
          </p>
        }
        <ng-content />
      </div>
    </article>
  `,
  styles: [`
    .story { display: grid; grid-template-columns: minmax(0, 260px) minmax(0, 1fr); gap: 18px; padding: 16px;
      border: 1px solid var(--border); border-radius: var(--radius-md); background: var(--surface); }
    .captures { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; align-content: start; }
    .capture { position: relative; border-radius: 12px; overflow: hidden; background: var(--surface-2); aspect-ratio: 4 / 3; }
    .capture.main { grid-column: 1 / -1; aspect-ratio: 16 / 10; }
    .capture img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .capture.empty { grid-column: 1 / -1; display: grid; place-items: center; color: var(--text-muted); }
    .capture.add { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; cursor: pointer;
      border: 1.5px dashed var(--border); background: transparent; color: var(--text-soft); font-size: 13px; text-align: center; padding: 6px; }
    .capture.add input { position: absolute; inset: 0; opacity: 0; cursor: pointer; }
    .remove { position: absolute; top: 6px; inset-inline-end: 6px; width: 28px; height: 28px; border-radius: 50%; border: 0;
      display: grid; place-items: center; background: rgba(14, 21, 48, .75); color: #fff; cursor: pointer; }
    .remove mat-icon { font-size: 18px; width: 18px; height: 18px; }
    .text { min-width: 0; display: flex; flex-direction: column; gap: 8px; }
    h3 { margin: 0; font-size: 18px; font-weight: 700; }
    dl { margin: 0; display: flex; flex-direction: column; gap: 8px; }
    dt { font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: .04em; color: var(--k-cobalt); }
    [dir='rtl'] dt { text-transform: none; letter-spacing: 0; }
    dd { margin: 2px 0 0; color: var(--text-soft); white-space: pre-line; }
    .see { display: inline-flex; align-items: center; gap: 4px; font-weight: 600; color: var(--k-cobalt); }
    .see mat-icon { font-size: 16px; width: 16px; height: 16px; }
    .incomplete { display: flex; align-items: center; flex-wrap: wrap; gap: 4px; margin: 4px 0 0; font-size: 14px; color: var(--k-brun); }
    .incomplete mat-icon { font-size: 18px; width: 18px; height: 18px; }
    @media (max-width: 700px) { .story { grid-template-columns: 1fr; padding: 12px; } }
  `]
})
export class RealisationStoryComponent {
  private readonly profiles = inject(ProfileService);
  readonly realisation = input.required<Realisation>();
  readonly editable = input(false);
  readonly uploading = input(false);
  readonly addCapture = output<File>();
  readonly removeCapture = output<number>();
  readonly maxCaptures = MAX_CAPTURES;
  readonly captures = computed(() => this.realisation().captureUrls ?? []);

  fileUrl(path: string): string | null {
    return this.profiles.fileUrl(path);
  }

  /** Labels PORTFOLIO.PART.<part>. */
  missingParts(r: Realisation): string[] {
    return [
      !r.objective && 'OBJECTIVE',
      !r.description && 'WHAT_I_DID',
      !r.result && 'RESULT',
      (r.captureUrls ?? []).length === 0 && 'CAPTURE'
    ].filter((p): p is string => !!p);
  }

  onFile(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (file) this.addCapture.emit(file);
  }
}
