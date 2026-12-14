import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { TranslateModule } from '@ngx-translate/core';
import { forkJoin } from 'rxjs';
import { AuthService } from '../../../../core/services/auth.service';
import { SelectionService } from '../../../../core/services/selection.service';
import { Membership } from '../../../../core/models/profile.model';
import { Dossier, Promotion, Trade } from '../../../../core/models/selection.model';
import { DossierStatusComponent } from '../../../../shared/components/dossier-status/dossier-status';
import { LocalizedPipe } from '../../../../shared/pipes/localized.pipe';
import { LocalDatePipe } from '../../../../shared/pipes/local-date.pipe';
import { MemberCardComponent } from '../../../../shared/components/member-card/member-card';
import { MemberCardDownloadComponent } from '../../../../shared/components/member-card/member-card-download';
import { ProfileService } from '../../../../core/services/profile.service';
import { ReferralCodesComponent } from '../referral-codes/referral-codes';

/**
 * « Ma sélection » (/freelancer/selection): the dossiers of the freelancer, and the
 * choice of the métier to open one in the promotion in progress. Members see their card.
 */
@Component({
  selector: 'app-selection-home',
  standalone: true,
  imports: [
    RouterLink, MatIconModule, MatProgressSpinnerModule, TranslateModule,
    DossierStatusComponent, LocalizedPipe, LocalDatePipe,
    MemberCardComponent, MemberCardDownloadComponent, ReferralCodesComponent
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

  readonly loading = signal(true);
  readonly creating = signal(false);
  readonly membership = signal<Membership | null>(null);
  readonly dossiers = signal<Dossier[]>([]);
  readonly promotion = signal<Promotion | null>(null);
  readonly trades = signal<Trade[]>([]);
  readonly chosenId = signal<number | null>(null);
  readonly city = signal<string | null>(null);
  readonly name = this.auth.currentUser()?.name ?? '';
  private readonly profiles = inject(ProfileService);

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
        if (membership) this.profiles.get(userId).subscribe({ next: p => this.city.set(p.city), error: () => undefined });
        this.dossiers.set(dossiers);
        this.promotion.set(promotion);
        this.trades.set(trades);
        const code = this.route.snapshot.queryParamMap.get('metier');
        const wanted = this.offered().find(o => o.trade.code === code);
        if (wanted) this.chosenId.set(wanted.trade.id);
        this.loading.set(false);
      },
      error: () => {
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
      error: () => {
        this.creating.set(false);
      }
    });
  }
}
