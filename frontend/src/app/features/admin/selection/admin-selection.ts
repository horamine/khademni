import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { TranslateModule } from '@ngx-translate/core';
import { SelectionService } from '../../../core/services/selection.service';
import { DOSSIER_STATUSES, Dossier, DossierStatus, Promotion } from '../../../core/models/selection.model';
import { DossierStatusComponent } from '../../../shared/components/dossier-status/dossier-status';
import { LocalizedPipe } from '../../../shared/pipes/localized.pipe';
import { LocalDatePipe } from '../../../shared/pipes/local-date.pipe';
import { AdminPromotionsComponent } from './admin-promotions';
import { AdminTradesComponent } from './admin-trades';

export type AdminSelectionTab = 'dossiers' | 'promotions' | 'metiers';

/**
 * Admin of the selection (/admin/selection): the dossiers (examiners, decision), the
 * promotions and their places, the métiers and their standard. One tab each.
 */
@Component({
  selector: 'app-admin-selection',
  standalone: true,
  imports: [
    RouterLink, FormsModule, MatIconModule, MatProgressSpinnerModule, TranslateModule,
    DossierStatusComponent, LocalizedPipe, LocalDatePipe, AdminPromotionsComponent, AdminTradesComponent
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './admin-selection.html',
  styleUrl: './admin-selection.scss'
})
export class AdminSelectionComponent implements OnInit {
  private readonly selection = inject(SelectionService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly tabs: AdminSelectionTab[] = ['dossiers', 'promotions', 'metiers'];
  readonly statuses = DOSSIER_STATUSES.filter(s => s !== 'BROUILLON');
  readonly tab = signal<AdminSelectionTab>('dossiers');
  readonly loading = signal(true);
  readonly dossiers = signal<Dossier[]>([]);
  readonly promotions = signal<Promotion[]>([]);
  readonly status = signal<DossierStatus | ''>('');
  readonly promotionId = signal<number | ''>('');

  /** Drafts are the freelancer's business: the admin sees deposited dossiers. */
  readonly visible = computed(() => this.dossiers().filter(d => d.status !== 'BROUILLON'));
  readonly counts = computed(() => {
    const counts: Partial<Record<DossierStatus, number>> = {};
    for (const d of this.visible()) counts[d.status] = (counts[d.status] ?? 0) + 1;
    return counts;
  });

  ngOnInit(): void {
    const tab = this.route.snapshot.queryParamMap.get('onglet') as AdminSelectionTab | null;
    if (tab && this.tabs.includes(tab)) this.tab.set(tab);
    this.selection.promotions().subscribe({ next: p => this.promotions.set(p), error: () => undefined });
    this.load();
  }

  show(tab: AdminSelectionTab): void {
    this.tab.set(tab);
    void this.router.navigate([], { relativeTo: this.route, queryParams: { onglet: tab }, replaceUrl: true });
  }

  load(): void {
    this.loading.set(true);
    this.selection.searchDossiers(this.status() || null, this.promotionId() || null).subscribe({
      next: d => {
        this.dossiers.set(d);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  /** Reviews sent out of the 2 expected. */
  sent(d: Dossier): number {
    return d.reviews?.filter(r => !!r.submittedAt).length ?? 0;
  }
}
