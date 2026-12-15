import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { SelectionService } from '../../../core/services/selection.service';
import { Observable } from 'rxjs';
import { filter, switchMap } from 'rxjs/operators';
import { NotifyService } from '../../../core/services/notify.service';
import { AuthService } from '../../../core/services/auth.service';
import { ProfileService } from '../../../core/services/profile.service';
import { ConfirmService } from '../../../shared/components/confirm-dialog/confirm-dialog';
import {
  AVAILABILITY_STATUSES, FreelancerProfile, GOVERNORATES, ProfileCompletion, Realisation
} from '../../../core/models/profile.model';
import { FreelancerAvatarComponent } from '../../../shared/components/freelancer-avatar/freelancer-avatar';
import { RealisationStoryComponent } from '../../../shared/components/realisation-story/realisation-story';
import { PresentationVideoComponent } from '../../../shared/components/presentation-video/presentation-video';
import { PortfolioStatusService } from '../../../core/services/portfolio-status.service';
import { PORTFOLIO_THRESHOLD } from '../../../core/onboarding/start-checklist';

/**
 * What to do after saving the portfolio: the first missing item while under 80 %,
 * then the dossier, then the missions (keys NEXT.STEP.<…>).
 */
export function portfolioNextStep(c: ProfileCompletion, member: boolean): { key: string; item?: string } {
  if (c.percent < (c.threshold || PORTFOLIO_THRESHOLD) && c.missing.length) {
    return { key: 'NEXT.STEP.ADD', item: c.missing[0] };
  }
  return { key: member ? 'NEXT.STEP.MISSIONS' : 'NEXT.STEP.DOSSIER' };
}

/** Same rules as the backend (FreelancerProfileRequest): links start with http:// or https://. */
const URL_PATTERN = /^https?:\/\/[^\s<>"]{1,290}$/;
const MB = 1024 * 1024;
export const MAX_REALISATIONS = 6;

/** Checks done before sending a file (the server checks the real content again). */
export function checkFile(file: File, kind: 'image' | 'cv'): string | null {
  if (kind === 'image') {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) return 'ERRORS.IMAGE_TYPE_INVALID';
    if (file.size > 2 * MB) return 'ERRORS.IMAGE_TOO_LARGE';
  } else {
    if (file.type !== 'application/pdf') return 'ERRORS.CV_TYPE_INVALID';
    if (file.size > 5 * MB) return 'ERRORS.CV_TOO_LARGE';
  }
  return null;
}

/**
 * « Mon portfolio »: the freelancer edits their profile, photo, CV and realisations (each told with
 * its objective, what was done, the result, screenshots and a link), sees the completion bar and
 * what is missing, and the video of the dossier. The profile becomes public at 80 %.
 */
@Component({
  selector: 'app-freelancer-profile',
  standalone: true,
  imports: [
    ReactiveFormsModule, RouterLink,
    MatButtonModule, MatIconModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatProgressSpinnerModule,
    TranslateModule, FreelancerAvatarComponent, RealisationStoryComponent, PresentationVideoComponent
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './profile.html',
  styleUrl: './profile.scss'
})
export class FreelancerProfileComponent implements OnInit {
  private readonly profiles = inject(ProfileService);
  private readonly auth = inject(AuthService);
  private readonly notify = inject(NotifyService);
  private readonly confirm = inject(ConfirmService);
  private readonly fb = inject(FormBuilder);
  private readonly status = inject(PortfolioStatusService);
  private readonly selection = inject(SelectionService);
  private readonly translate = inject(TranslateService);

  readonly governorates = GOVERNORATES;
  readonly statuses = AVAILABILITY_STATUSES;
  readonly maxRealisations = MAX_REALISATIONS;
  readonly threshold = PORTFOLIO_THRESHOLD;

  readonly userId = this.auth.userId();
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly uploading = signal<string | null>(null);
  readonly profile = signal<FreelancerProfile | null>(null);
  readonly completion = signal<ProfileCompletion | null>(null);
  readonly realisations = signal<Realisation[]>([]);
  /** Id of the realisation being edited, 0 for a new one, null when the form is closed. */
  readonly editing = signal<number | null>(null);

  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    jobTitle: ['', [Validators.maxLength(100)]],
    city: [null as string | null],
    dailyRate: [null as number | null, [Validators.min(0), Validators.max(100000)]],
    availabilityStatus: [null as string | null],
    skills: [''],
    bio: ['', [Validators.maxLength(1000)]],
    githubUrl: ['', [Validators.pattern(URL_PATTERN)]],
    behanceUrl: ['', [Validators.pattern(URL_PATTERN)]],
    linkedinUrl: ['', [Validators.pattern(URL_PATTERN)]],
    websiteUrl: ['', [Validators.pattern(URL_PATTERN)]]
  });

  readonly realisationForm = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.maxLength(100)]],
    objective: ['', [Validators.maxLength(500)]],
    description: ['', [Validators.maxLength(1000)]],
    result: ['', [Validators.maxLength(500)]],
    link: ['', [Validators.pattern(URL_PATTERN)]]
  });

  readonly linkFields = ['githubUrl', 'behanceUrl', 'linkedinUrl', 'websiteUrl'] as const;

  ngOnInit(): void {
    if (!this.userId) return;
    this.profiles.get(this.userId).subscribe({
      next: (p) => {
        this.setProfile(p);
        this.form.patchValue({
          name: p.name,
          jobTitle: p.jobTitle ?? '',
          city: p.city,
          dailyRate: p.dailyRate,
          availabilityStatus: p.availabilityStatus,
          skills: (p.skills ?? []).join(', '),
          bio: p.bio ?? '',
          githubUrl: p.githubUrl ?? '',
          behanceUrl: p.behanceUrl ?? '',
          linkedinUrl: p.linkedinUrl ?? '',
          websiteUrl: p.websiteUrl ?? ''
        });
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
    this.profiles.realisations(this.userId).subscribe(list => this.realisations.set(list));
  }

  // ---- profile ----

  save(): void {
    if (this.form.invalid || !this.userId) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const text = (s: string) => (s.trim() === '' ? null : s.trim());
    this.saving.set(true);
    this.profiles.update(this.userId, {
      name: v.name.trim(),
      jobTitle: text(v.jobTitle),
      city: v.city as FreelancerProfile['city'],
      dailyRate: v.dailyRate === null || (v.dailyRate as unknown) === '' ? null : Math.round(Number(v.dailyRate)),
      availabilityStatus: v.availabilityStatus as FreelancerProfile['availabilityStatus'],
      skills: v.skills.split(',').map(s => s.trim()).filter(Boolean),
      bio: text(v.bio),
      githubUrl: text(v.githubUrl),
      behanceUrl: text(v.behanceUrl),
      linkedinUrl: text(v.linkedinUrl),
      websiteUrl: text(v.websiteUrl)
    }).subscribe({
      next: (p) => {
        this.profile.set(p);
        this.saving.set(false);
        this.refreshCompletion(c => this.announce('NEXT.DONE.PORTFOLIO', c));
      },
      error: () => this.saving.set(false)
    });
  }

  // ---- photo and CV ----

  onPhoto(event: Event): void {
    this.upload(event, 'image', 'photo', (file) => this.profiles.uploadPhoto(this.userId!, file), 'PROFILE_EDIT.PHOTO_SAVED');
  }

  onCv(event: Event): void {
    this.upload(event, 'cv', 'cv', (file) => this.profiles.uploadCv(this.userId!, file), 'PROFILE_EDIT.CV_SAVED');
  }

  removePhoto(): void {
    this.profiles.deletePhoto(this.userId!).subscribe(p => this.setProfile(p));
  }

  removeCv(): void {
    this.confirm.ask({ message: 'PROFILE_EDIT.CV_DELETE_CONFIRM', confirm: 'COMMON.DELETE', danger: true })
      .pipe(filter(Boolean), switchMap(() => this.profiles.deleteCv(this.userId!)))
      .subscribe(p => this.setProfile(p));
  }

  viewCv(): void {
    this.profiles.downloadCv(this.userId!).subscribe(blob => {
      const url = URL.createObjectURL(blob);
      window.open(url, '_blank', 'noopener');
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    });
  }

  private upload(event: Event, kind: 'image' | 'cv', slot: string,
                 send: (file: File) => Observable<FreelancerProfile>, successKey: string): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file || !this.userId) return;
    const problem = checkFile(file, kind);
    if (problem) {
      this.notify.error(problem);
      return;
    }
    this.uploading.set(slot);
    send(file).subscribe({
      next: (p) => {
        this.setProfile(p);
        this.uploading.set(null);
        this.notify.success(successKey);
      },
      error: () => this.uploading.set(null)
    });
  }

  // ---- realisations ----

  startRealisation(r?: Realisation): void {
    this.editing.set(r ? r.id : 0);
    this.realisationForm.reset({
      title: r?.title ?? '', objective: r?.objective ?? '', description: r?.description ?? '',
      result: r?.result ?? '', link: r?.link ?? ''
    });
  }

  cancelRealisation(): void {
    this.editing.set(null);
  }

  saveRealisation(): void {
    const id = this.editing();
    if (id === null || this.realisationForm.invalid || !this.userId) {
      this.realisationForm.markAllAsTouched();
      return;
    }
    const v = this.realisationForm.getRawValue();
    const input = {
      title: v.title.trim(),
      objective: v.objective.trim() || null,
      description: v.description.trim() || null,
      result: v.result.trim() || null,
      link: v.link.trim() || null
    };
    const request = id === 0
      ? this.profiles.addRealisation(this.userId, input)
      : this.profiles.updateRealisation(this.userId, id, input);
    request.subscribe(saved => {
      this.replaceRealisation(saved);
      this.editing.set(null);
      this.refreshCompletion(c => this.announce('NEXT.DONE.REALISATION', c));
    });
  }

  deleteRealisation(r: Realisation): void {
    this.confirm.ask({ message: 'PROFILE_EDIT.REALISATION_DELETE_CONFIRM', params: { title: r.title },
      confirm: 'COMMON.DELETE', danger: true })
      .pipe(filter(Boolean), switchMap(() => this.profiles.deleteRealisation(this.userId!, r.id)))
      .subscribe(() => {
        this.realisations.update(list => list.filter(x => x.id !== r.id));
        this.refreshCompletion();
      });
  }

  /** A screenshot more (3 at most): the first one becomes the main image. */
  addCapture(r: Realisation, file: File): void {
    if (!this.userId) return;
    const problem = checkFile(file, 'image');
    if (problem) {
      this.notify.error(problem);
      return;
    }
    this.uploading.set('realisation-' + r.id);
    this.profiles.addCapture(this.userId, r.id, file).subscribe({
      next: (saved) => {
        this.replaceRealisation(saved);
        this.uploading.set(null);
        this.refreshCompletion();
      },
      error: () => this.uploading.set(null)
    });
  }

  removeCapture(r: Realisation, index: number): void {
    if (!this.userId) return;
    this.profiles.deleteCapture(this.userId, r.id, index).subscribe(saved => {
      this.replaceRealisation(saved);
      this.refreshCompletion();
    });
  }

  imageUrl(path: string | null): string | null {
    return this.profiles.fileUrl(path);
  }

  private replaceRealisation(saved: Realisation): void {
    this.realisations.update(list => list.some(x => x.id === saved.id)
      ? list.map(x => (x.id === saved.id ? saved : x))
      : [...list, saved]);
  }

  private setProfile(p: FreelancerProfile): void {
    this.profile.set(p);
    this.refreshCompletion();
  }

  private refreshCompletion(then?: (c: ProfileCompletion) => void): void {
    if (this.userId) {
      this.profiles.completion(this.userId).subscribe(c => {
        this.completion.set(c);
        // The banner and the checklist follow at once
        this.status.set(c);
        then?.(c);
      });
    }
  }

  /** « Portfolio enregistré — prochaine étape : … » */
  private announce(doneKey: string, c: ProfileCompletion): void {
    const next = portfolioNextStep(c, !!this.selection.myMembership());
    const item = next.item ? this.translate.instant('PROFILE_EDIT.MISSING.' + next.item) : '';
    this.notify.next(doneKey, next.key, { item });
  }
}
