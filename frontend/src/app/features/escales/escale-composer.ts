import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, inject, input, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { TranslateModule } from '@ngx-translate/core';
import { ESCALE_LIMITS, Escale } from '../../core/models/escale.model';
import { EscaleService } from '../../core/services/escale.service';
import { NotifyService } from '../../core/services/notify.service';

/** Telling an escale (or correcting one's own): the three fixed parts and an image. */
@Component({
  selector: 'app-escale-composer',
  standalone: true,
  imports: [ReactiveFormsModule, MatIconModule, MatProgressSpinnerModule, TranslateModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form class="composer k-panel" [formGroup]="form" (ngSubmit)="submit()" data-escale-composer>
      <h2 class="k-section-title">{{ (editing() ? 'ESCALES.COMPOSER.EDIT_TITLE' : 'ESCALES.COMPOSER.TITLE') | translate }}</h2>
      <p class="intro">{{ 'ESCALES.COMPOSER.INTRO' | translate }}</p>

      <label class="k-field">
        <span>{{ 'ESCALES.PART.REQUEST' | translate }}</span>
        <textarea formControlName="request" rows="2" dir="auto" [attr.maxlength]="limits.request.max"
                  [placeholder]="'ESCALES.COMPOSER.REQUEST_HINT' | translate" data-field="request"></textarea>
      </label>
      <label class="k-field">
        <span>{{ 'ESCALES.PART.ANSWER' | translate }}</span>
        <textarea formControlName="answer" rows="5" dir="auto" [attr.maxlength]="limits.answer.max"
                  [placeholder]="'ESCALES.COMPOSER.ANSWER_HINT' | translate" data-field="answer"></textarea>
      </label>
      <label class="k-field">
        <span>{{ 'ESCALES.PART.LESSON' | translate }}</span>
        <textarea formControlName="lesson" rows="3" dir="auto" [attr.maxlength]="limits.lesson.max"
                  [placeholder]="'ESCALES.COMPOSER.LESSON_HINT' | translate" data-field="lesson"></textarea>
      </label>

      <div class="image-row">
        @if (preview()) {
          <img class="preview" [src]="preview()" alt="" />
        }
        <label class="k-btn k-btn-outline k-btn-sm file-btn">
          <mat-icon>add_photo_alternate</mat-icon>
          {{ (preview() ? 'ESCALES.COMPOSER.IMAGE_CHANGE' : 'ESCALES.COMPOSER.IMAGE_ADD') | translate }}
          <input type="file" accept="image/jpeg,image/png,image/webp" (change)="onFile($event)" data-field="file" />
        </label>
        <span class="hint">{{ 'ESCALES.COMPOSER.IMAGE_HINT' | translate }}</span>
      </div>

      <label class="public-row">
        <input type="checkbox" formControlName="publicEscale" />
        <span>{{ 'ESCALES.COMPOSER.PUBLIC' | translate }}</span>
      </label>

      @if (showErrors() && (form.invalid || !hasImage())) {
        <p class="error" role="alert">{{ 'ESCALES.COMPOSER.INCOMPLETE' | translate }}</p>
      }

      <div class="k-actions">
        <button type="submit" class="k-btn k-btn-primary k-btn-sm" [disabled]="saving()" data-escale-submit>
          @if (saving()) { <mat-spinner diameter="18" /> }
          {{ (editing() ? 'ESCALES.COMPOSER.SAVE' : 'ESCALES.COMPOSER.PUBLISH') | translate }}
        </button>
        <button type="button" class="k-btn k-btn-outline k-btn-sm" (click)="cancelled.emit()">{{ 'COMMON.CANCEL' | translate }}</button>
      </div>
    </form>
  `,
  styles: [`
    .composer { display: flex; flex-direction: column; gap: 14px; }
    .intro { margin: -8px 0 4px; color: var(--text-muted); }
    textarea { resize: vertical; min-height: 56px; font: inherit; }
    .image-row { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
    .preview { width: 96px; height: 72px; object-fit: cover; border-radius: 10px; background: var(--surface-2); }
    .file-btn { position: relative; overflow: hidden; }
    .file-btn input { position: absolute; inset: 0; opacity: 0; cursor: pointer; }
    .hint { color: var(--text-muted); font-size: 13px; }
    .public-row { display: flex; align-items: center; gap: 10px; cursor: pointer; }
    .public-row input { width: 18px; height: 18px; accent-color: var(--k-encre); }
    .error { margin: 0; color: var(--error); font-weight: 600; }
  `]
})
export class EscaleComposerComponent implements OnInit, OnDestroy {
  private readonly fb = inject(FormBuilder);
  private readonly escales = inject(EscaleService);
  private readonly notify = inject(NotifyService);

  /** The escale being corrected, or null to tell a new one. */
  readonly editing = input<Escale | null>(null);
  readonly saved = output<Escale>();
  readonly cancelled = output<void>();

  readonly limits = ESCALE_LIMITS;
  readonly saving = signal(false);
  readonly showErrors = signal(false);
  readonly preview = signal<string | null>(null);
  private file: File | null = null;
  private objectUrl: string | null = null;

  readonly form = this.fb.nonNullable.group({
    request: ['', [Validators.required, Validators.minLength(ESCALE_LIMITS.request.min), Validators.maxLength(ESCALE_LIMITS.request.max)]],
    answer: ['', [Validators.required, Validators.minLength(ESCALE_LIMITS.answer.min), Validators.maxLength(ESCALE_LIMITS.answer.max)]],
    lesson: ['', [Validators.required, Validators.minLength(ESCALE_LIMITS.lesson.min), Validators.maxLength(ESCALE_LIMITS.lesson.max)]],
    publicEscale: [true]
  });

  ngOnInit(): void {
    const e = this.editing();
    if (e) {
      this.form.setValue({ request: e.request, answer: e.answer, lesson: e.lesson, publicEscale: e.publicEscale });
      this.preview.set(this.escales.fileUrl(e.imageUrl));
    }
  }

  ngOnDestroy(): void {
    if (this.objectUrl) URL.revokeObjectURL(this.objectUrl);
  }

  hasImage(): boolean {
    return !!this.file || !!this.editing()?.imageUrl;
  }

  onFile(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    input.value = '';
    if (!file) return;
    this.file = file;
    if (this.objectUrl) URL.revokeObjectURL(this.objectUrl);
    this.objectUrl = URL.createObjectURL(file);
    this.preview.set(this.objectUrl);
  }

  submit(): void {
    if (this.form.invalid || !this.hasImage()) {
      this.showErrors.set(true);
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    const draft = this.form.getRawValue();
    const editing = this.editing();
    const request = editing
      ? this.escales.update(editing.id, draft, this.file)
      : this.escales.create(draft, this.file as File);
    request.subscribe({
      next: escale => {
        this.saving.set(false);
        this.notify.success(editing ? 'ESCALES.COMPOSER.SAVED' : 'ESCALES.COMPOSER.PUBLISHED');
        this.saved.emit(escale);
      },
      error: () => this.saving.set(false)
    });
  }
}
