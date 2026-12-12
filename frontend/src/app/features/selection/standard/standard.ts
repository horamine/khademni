import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { TranslateModule } from '@ngx-translate/core';
import { forkJoin } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { SelectionService } from '../../../core/services/selection.service';
import { Role } from '../../../core/models/user.model';
import { Promotion, Standard, Trade } from '../../../core/models/selection.model';
import { LocalizedPipe } from '../../../shared/pipes/localized.pipe';
import { LocalDatePipe } from '../../../shared/pipes/local-date.pipe';
import { StandardChecklistComponent } from '../../../shared/components/standard-checklist/standard-checklist';

/**
 * « Le standard » (/standard): what Khademni asks for each métier, the promotion
 * in progress (closing date, places left) and the « Je candidate » button. Public.
 */
@Component({
  selector: 'app-standard',
  standalone: true,
  imports: [RouterLink, MatIconModule, MatProgressSpinnerModule, TranslateModule, LocalizedPipe, LocalDatePipe, StandardChecklistComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './standard.html',
  styleUrl: './standard.scss'
})
export class StandardComponent implements OnInit {
  private readonly selection = inject(SelectionService);
  private readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly loading = signal(true);
  readonly failed = signal(false);
  readonly trades = signal<Trade[]>([]);
  readonly promotion = signal<Promotion | null>(null);
  readonly selectedId = signal<number | null>(null);
  readonly standard = signal<Standard | null>(null);
  readonly loadingStandard = signal(false);

  readonly selected = computed(() => this.trades().find(t => t.id === this.selectedId()) ?? null);
  /** Places left for the chosen métier in the open promotion; null when it is not offered there. */
  readonly placesLeft = computed(() => {
    const p = this.promotion();
    const id = this.selectedId();
    const places = p?.places.find(x => x.tradeId === id);
    return places ? Math.max(0, places.places - places.admitted) : null;
  });
  readonly totalPlacesLeft = computed(() =>
    (this.promotion()?.places ?? []).reduce((sum, p) => sum + Math.max(0, p.places - p.admitted), 0));

  /** Who sees which call to action. */
  readonly visitor = computed<'anonymous' | 'freelancer' | 'member' | 'other'>(() => {
    const role = this.auth.role();
    if (!role) return 'anonymous';
    if (role !== Role.FREELANCER) return 'other';
    return this.selection.myMembership() ? 'member' : 'freelancer';
  });

  ngOnInit(): void {
    const userId = this.auth.userId();
    if (this.auth.role() === Role.FREELANCER && userId) {
      this.selection.loadMyMembership(userId).subscribe();
    }
    forkJoin({ trades: this.selection.trades(), promotion: this.selection.currentPromotion() }).subscribe({
      next: ({ trades, promotion }) => {
        this.trades.set(trades);
        this.promotion.set(promotion);
        this.loading.set(false);
        const code = this.route.snapshot.queryParamMap.get('metier');
        const first = trades.find(t => t.code === code) ?? trades[0];
        if (first) this.select(first, false);
      },
      error: () => {
        this.failed.set(true);
        this.loading.set(false);
      }
    });
  }

  select(trade: Trade, updateUrl = true): void {
    if (this.selectedId() === trade.id && this.standard()) return;
    this.selectedId.set(trade.id);
    this.loadingStandard.set(true);
    if (updateUrl) {
      void this.router.navigate([], {
        relativeTo: this.route, queryParams: { metier: trade.code }, replaceUrl: true
      });
    }
    this.selection.standard(trade.id).subscribe({
      next: s => {
        if (this.selectedId() === trade.id) {
          this.standard.set(s);
          this.loadingStandard.set(false);
        }
      },
      error: () => this.loadingStandard.set(false)
    });
  }
}
