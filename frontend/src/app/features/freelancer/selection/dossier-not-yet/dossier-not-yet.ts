import { ChangeDetectionStrategy, Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { TranslateModule } from '@ngx-translate/core';
import { SelectionService } from '../../../../core/services/selection.service';
import { Dossier, Promotion } from '../../../../core/models/selection.model';
import { LocalizedPipe } from '../../../../shared/pipes/localized.pipe';
import { LocalDatePipe } from '../../../../shared/pipes/local-date.pipe';
import { criterionVerdict, feedbackComments } from '../dossier-steps';

/**
 * « Pas encore »: what the examiners said on each criterion, frankly and without names,
 * and the way to the next promotion. Criteria still to work on come first.
 */
@Component({
  selector: 'app-dossier-not-yet',
  standalone: true,
  imports: [RouterLink, MatIconModule, TranslateModule, LocalizedPipe, LocalDatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dossier-not-yet.html',
  styleUrl: './dossier-not-yet.scss'
})
export class DossierNotYetComponent implements OnInit {
  private readonly selection = inject(SelectionService);

  readonly dossier = input.required<Dossier>();
  /** The next promotion to open, if the admin already planned it. */
  readonly next = signal<Promotion | null>(null);

  readonly items = computed(() => {
    const rows = this.dossier().items.map(item => ({ item, verdict: criterionVerdict(item), comments: feedbackComments(item) }));
    // To work on first, then reached
    return [...rows.filter(r => r.verdict !== 'ATTEINT'), ...rows.filter(r => r.verdict === 'ATTEINT')];
  });
  readonly reached = computed(() => this.items().filter(r => r.verdict === 'ATTEINT').length);

  ngOnInit(): void {
    const today = new Date().toISOString().slice(0, 10);
    this.selection.promotions().subscribe({
      next: list => {
        const upcoming = list.filter(p => p.open || p.opensOn > today).filter(p => p.id !== this.dossier().promotion.id);
        upcoming.sort((a, b) => a.opensOn.localeCompare(b.opensOn));
        this.next.set(upcoming[0] ?? null);
      },
      error: () => undefined
    });
  }
}
