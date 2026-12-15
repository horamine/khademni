import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatDialog } from '@angular/material/dialog';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { TranslateModule } from '@ngx-translate/core';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { AuthService } from '../../../core/services/auth.service';
import { ProfileService } from '../../../core/services/profile.service';
import { Role } from '../../../core/models/user.model';
import { FreelancerProfile, Realisation, Review } from '../../../core/models/profile.model';
import { AmountPipe } from '../../../shared/pipes/amount.pipe';
import { LocalDatePipe } from '../../../shared/pipes/local-date.pipe';
import { RatingStarsComponent } from '../../../shared/components/rating-stars/rating-stars';
import { FreelancerAvatarComponent } from '../../../shared/components/freelancer-avatar/freelancer-avatar';
import { AvailabilityPillComponent } from '../../../shared/components/availability-pill/availability-pill';
import { MemberCardComponent } from '../../../shared/components/member-card/member-card';
import { MemberCardDownloadComponent } from '../../../shared/components/member-card/member-card-download';
import { openInviteDialog } from '../../../shared/components/invite-dialog/invite-dialog';
import { RealisationStoryComponent } from '../../../shared/components/realisation-story/realisation-story';
import { PresentationVideoComponent } from '../../../shared/components/presentation-video/presentation-video';
import { HttpErrorResponse } from '@angular/common/http';

/** Public profile of a freelancer (/freelancers/:id), seen by companies and by the freelancer. */
@Component({
  selector: 'app-public-profile',
  standalone: true,
  imports: [
    RouterLink, MatIconModule, MatProgressSpinnerModule, TranslateModule,
    AmountPipe, LocalDatePipe, RatingStarsComponent, FreelancerAvatarComponent, AvailabilityPillComponent,
    MemberCardComponent, MemberCardDownloadComponent, RealisationStoryComponent, PresentationVideoComponent
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './public-profile.html',
  styleUrl: './public-profile.scss'
})
export class PublicProfileComponent implements OnInit {
  private readonly profiles = inject(ProfileService);
  private readonly auth = inject(AuthService);
  private readonly dialog = inject(MatDialog);

  private readonly route = inject(ActivatedRoute);
  private readonly id = Number(this.route.snapshot.paramMap.get('id'));

  readonly loading = signal(true);
  readonly notFound = signal(false);
  /** The portfolio is under 80 %: the profile is not public yet (visitors without an account). */
  readonly notPublic = signal(false);
  readonly downloading = signal(false);
  readonly profile = signal<FreelancerProfile | null>(null);
  readonly realisations = signal<Realisation[]>([]);
  readonly reviews = signal<Review[]>([]);

  readonly isCompany = computed(() => this.auth.role() === Role.CLIENT);
  readonly isOwner = computed(() => this.auth.userId() === this.id);
  readonly links = computed(() => {
    const p = this.profile();
    if (!p) return [];
    return [
      { key: 'GITHUB', url: p.githubUrl },
      { key: 'BEHANCE', url: p.behanceUrl },
      { key: 'LINKEDIN', url: p.linkedinUrl },
      { key: 'WEBSITE', url: p.websiteUrl }
    ].filter(l => !!l.url);
  });

  ngOnInit(): void {
    const id = this.id;
    forkJoin({
      profile: this.profiles.get(id, true),
      realisations: this.profiles.realisations(id).pipe(catchError(() => of([] as Realisation[]))),
      reviews: this.profiles.reviews(id).pipe(catchError(() => of([] as Review[])))
    }).subscribe({
      next: ({ profile, realisations, reviews }) => {
        this.profile.set(profile);
        this.realisations.set(realisations);
        this.reviews.set(reviews);
        this.loading.set(false);
      },
      error: (e: HttpErrorResponse) => {
        this.notPublic.set(e?.error?.code === 'PROFILE_NOT_PUBLIC');
        this.notFound.set(true);
        this.loading.set(false);
      }
    });
  }

  imageUrl(path: string | null): string | null {
    return this.profiles.fileUrl(path);
  }

  /** "Inviter à un projet": only a company, only a member of Khademni. */
  invite(p: FreelancerProfile): void {
    openInviteDialog(this.dialog, { freelancerId: p.id, freelancerName: p.name });
  }

  downloadCv(): void {
    const p = this.profile();
    if (!p) return;
    this.downloading.set(true);
    this.profiles.downloadCv(p.id).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `CV-${p.name.replace(/[^\p{L}\p{N}]+/gu, '-')}.pdf`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        this.downloading.set(false);
      },
      error: () => this.downloading.set(false)
    });
  }
}
