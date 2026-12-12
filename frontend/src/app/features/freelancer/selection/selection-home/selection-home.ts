import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { forkJoin } from 'rxjs';
import { AuthService } from '../../../../core/services/auth.service';
import { SelectionService } from '../../../../core/services/selection.service';
import { NotifyService } from '../../../../core/services/notify.service';
import { errorKey } from '../../../../core/utils/api-error';
import { Membership } from '../../../../core/models/profile.model';
import { Dossier, Promotion, Trade } from '../../../../core/models/selection.model';
import { DossierStatusComponent } from '../../../../shared/components/dossier-status/dossier-status';
import { LocalizedPipe } from '../../../../shared/pipes/localized.pipe';
import { LocalDatePipe } from '../../../../shared/pipes/local-date.pipe';

/**
 * « Ma sélection » (/freelancer/selection): the dossiers of the freelancer, and the
 * choice of the métier to open one in the promotion in progress. Members see their card.
 */
@Component({
  selector: 'app-selection-home',
  standalone: true,
  imports: [
    RouterLink, MatIconModule, MatProgressSpinnerModule, TranslateModule,
    DossierStatusComponent, LocalizedPipe, LocalDatePipe
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './selection-home.html',
  styleUrl: './selection-home.scss'
})
export class SelectionHomeComponent implements OnInit {
  private readonly selection = inject(SelectionService);
  private readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly notify = inject(NotifyService);
  private readonly translate = inject(TranslateService);

  readonly loading = signal(true);
  readonly creating = signal(false);
  readonly membership = signal<Membership | null>(null);
  readonly dossiers = signal<Dossier[]>([]);
  readonly promotion = signal<Promotion | null>(null);
  readonly trades = signal<Trade[]>([]);
  readonly chosenId = signal<number | null>(null);

  /** The dossier of the freelancer in the promotion in progress, if any. */
  readonly current = computed(() => {
    const p = this.promotion();
    return p ? this.dossiers().find(d => d.promotion.id === p.id) ?? null : null;
  });
  readonly history = computed(() => this.dossiers().filter(d => d !== this.current()));
  /** Métiers offered in the promotion, with their places left. */
  readonly offered = computed(() => {
    const p = this.promotion();
    if (!p) return [];
    return this.trades()
      .map(t => ({ trade: t, places: p.places.find(x => x.tradeId === t.id) }))
      .filter(x => !!x.places)
      .map(x => ({ trade: x.trade, left: Math.max(0, x.places!.places - x.places!.admitted) }));
  });

  ngOnInit(): void {
    const userId = this.auth.userId()!;
    forkJoin({
      membership: this.selection.loadMyMembership(userId, true),
      dossiers: this.selection.myDossiers(),
      promotion: this.selection.currentPromotion(),
      trades: this.selection.trades()
    }).subscribe({
      next: ({ membership, dossiers, promotion, trades }) => {
        this.membership.set(membership);
        this.dossiers.set(dossiers);
        this.promotion.set(promotion);
        this.trades.set(trades);
        const code = this.route.snapshot.queryParamMap.get('metier');
        const wanted = this.offered().find(o => o.trade.code === code);
        if (wanted) this.chosenId.set(wanted.trade.id);
        this.loading.set(false);
      },
      error: (e: HttpErrorResponse) => {
        this.notify.error(errorKey(e, this.translate));
        this.loading.set(false);
      }
    });
  }

  open(): void {
    const tradeId = this.chosenId();
    if (!tradeId) return;
    this.creating.set(true);
    this.selection.createDossier(tradeId).subscribe({
      next: d => void this.router.navigate(['/freelancer/selection/dossiers', d.id]),
      error: (e: HttpErrorResponse) => {
        this.creating.set(false);
        this.notify.error(errorKey(e, this.translate));
      }
    });
  }
}
