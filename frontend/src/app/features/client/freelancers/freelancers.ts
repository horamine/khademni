import { ChangeDetectionStrategy, Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, ParamMap, Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { TranslateModule } from '@ngx-translate/core';
import { debounceTime, map, switchMap, tap } from 'rxjs/operators';
import { ProfileService } from '../../../core/services/profile.service';
import {
  FreelancerCard, FreelancerFilters, FreelancerSort, GOVERNORATES, Governorate, PageResponse
} from '../../../core/models/profile.model';
import { AmountPipe } from '../../../shared/pipes/amount.pipe';
import { RatingStarsComponent } from '../../../shared/components/rating-stars/rating-stars';
import { FreelancerAvatarComponent } from '../../../shared/components/freelancer-avatar/freelancer-avatar';
import { AvailabilityPillComponent } from '../../../shared/components/availability-pill/availability-pill';
import { openInviteDialog } from '../../../shared/components/invite-dialog/invite-dialog';

export const PAGE_SIZE = 12;
const SORTS: FreelancerSort[] = ['rating', 'rateAsc', 'rateDesc'];

/** Filters read from the URL (?city=SFAX&skill=angular&page=2…), so "back" keeps them. */
export function filtersFromQuery(q: ParamMap): FreelancerFilters {
  const num = (key: string) => {
    const v = q.get(key);
    return v !== null && v !== '' && !Number.isNaN(Number(v)) ? Number(v) : null;
  };
  const city = q.get('city');
  const sort = q.get('sort') as FreelancerSort | null;
  return {
    jobTitle: q.get('jobTitle'),
    city: city && (GOVERNORATES as readonly string[]).includes(city) ? (city as Governorate) : null,
    skill: q.get('skill'),
    maxRate: num('maxRate'),
    minRating: num('minRating'),
    available: q.get('available') === 'true',
    sort: sort && SORTS.includes(sort) ? sort : 'rating',
    page: Math.max(0, num('page') ?? 0),
    size: PAGE_SIZE
  };
}

/** Freelancer list for companies: cards, filters, sort and server-side paging. */
@Component({
  selector: 'app-client-freelancers',
  standalone: true,
  imports: [
    ReactiveFormsModule, RouterLink,
    MatIconModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatProgressSpinnerModule,
    TranslateModule, AmountPipe, RatingStarsComponent, FreelancerAvatarComponent, AvailabilityPillComponent
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './freelancers.html',
  styleUrl: './freelancers.scss'
})
export class ClientFreelancersComponent implements OnInit {
  private readonly profiles = inject(ProfileService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly fb = inject(FormBuilder);
  private readonly dialog = inject(MatDialog);

  readonly governorates = GOVERNORATES;
  readonly sorts = SORTS;
  readonly minRatings = [3, 4, 4.5];

  readonly loading = signal(true);
  readonly result = signal<PageResponse<FreelancerCard> | null>(null);
  readonly page = signal(0);

  readonly form = this.fb.group({
    jobTitle: [''],
    city: [null as Governorate | null],
    skill: [''],
    maxRate: [null as number | null],
    minRating: [null as number | null],
    available: [false],
    sort: ['rating' as FreelancerSort]
  });

  ngOnInit(): void {
    const initial = filtersFromQuery(this.route.snapshot.queryParamMap);
    this.form.patchValue({
      jobTitle: initial.jobTitle ?? '', city: initial.city ?? null, skill: initial.skill ?? '',
      maxRate: initial.maxRate ?? null, minRating: initial.minRating ?? null,
      available: !!initial.available, sort: initial.sort ?? 'rating'
    }, { emitEvent: false });

    // Any filter change goes back to the first page
    this.form.valueChanges
      .pipe(debounceTime(350), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.navigate(0));

    this.route.queryParamMap.pipe(
      map(filtersFromQuery),
      tap(filters => {
        this.page.set(filters.page ?? 0);
        this.loading.set(true);
      }),
      switchMap(filters => this.profiles.search(filters)),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: (res) => {
        this.result.set(res);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  goTo(page: number): void {
    this.navigate(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  reset(): void {
    this.form.reset({ jobTitle: '', city: null, skill: '', maxRate: null, minRating: null, available: false, sort: 'rating' });
  }

  private navigate(page: number): void {
    const v = this.form.getRawValue();
    const clean = (value: unknown) => (value === null || value === '' || value === false ? null : value);
    this.router.navigate([], {
      relativeTo: this.route,
      replaceUrl: true,
      queryParams: {
        jobTitle: clean(v.jobTitle?.trim()), city: clean(v.city), skill: clean(v.skill?.trim()),
        maxRate: clean(v.maxRate), minRating: clean(v.minRating), available: clean(v.available),
        sort: v.sort === 'rating' ? null : v.sort, page: page > 0 ? page : null
      }
    });
  }

  /** "Inviter à un projet" (members only). */
  invite(f: FreelancerCard): void {
    openInviteDialog(this.dialog, { freelancerId: f.id, freelancerName: f.name });
  }
}
