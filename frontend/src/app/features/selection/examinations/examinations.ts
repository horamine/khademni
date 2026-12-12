import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { TranslateModule } from '@ngx-translate/core';
import { AuthService } from '../../../core/services/auth.service';
import { SelectionService } from '../../../core/services/selection.service';
import { Dossier } from '../../../core/models/selection.model';
import { DossierStatusComponent } from '../../../shared/components/dossier-status/dossier-status';
import { LocalizedPipe } from '../../../shared/pipes/localized.pipe';
import { LocalDatePipe } from '../../../shared/pipes/local-date.pipe';

/** Examiner space (/selection/examens): the dossiers assigned to me, to review first. */
@Component({
  selector: 'app-examinations',
  standalone: true,
  imports: [RouterLink, MatIconModule, MatProgressSpinnerModule, TranslateModule, DossierStatusComponent, LocalizedPipe, LocalDatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="k-page">
      <p class="k-kicker">{{ 'SELECTION.EXAM.KICKER' | translate }}</p>
      <h1 class="k-page-title">{{ 'SELECTION.EXAM.TITLE' | translate }}</h1>
      <p class="k-lead">{{ 'SELECTION.EXAM.LEAD' | translate }}</p>

      @if (loading()) {
        <div class="loading-center"><mat-spinner diameter="40"></mat-spinner></div>
      } @else if (rows().length === 0) {
        <div class="empty-state"><mat-icon>inbox</mat-icon><p>{{ 'SELECTION.EXAM.EMPTY' | translate }}</p></div>
      } @else {
        <ul class="list">
          @for (r of rows(); track r.dossier.id) {
            <li>
              <a class="k-panel row" [routerLink]="['/selection/examens', r.dossier.id]">
                <div class="main">
                  <span class="who" dir="auto">{{ r.dossier.freelancer.name }}</span>
                  <span class="meta">
                    {{ r.dossier.trade | localized:'name' }} ·
                    {{ 'SELECTION.PROMOTION_NAME' | translate: { name: r.dossier.promotion.name } }}
                    @if (r.dossier.sponsored) { · <span class="sponsored">{{ 'SELECTION.EXAM.SPONSORED' | translate }}</span> }
                  </span>
                </div>
                <app-dossier-status [status]="r.dossier.status" />
                <span class="mine" [class.todo]="!r.sent">
                  {{ (r.sent ? 'SELECTION.EXAM.SENT_ON' : 'SELECTION.EXAM.TO_DO') | translate: { date: (r.sent | localDate:'short') } }}
                </span>
              </a>
            </li>
          }
        </ul>
      }
    </div>
  `,
  styles: `
    .list { list-style: none; margin: 32px 0 0; padding: 0; display: flex; flex-direction: column; gap: 12px; }
    .row {
      display: flex; flex-wrap: wrap; align-items: center; gap: 10px 20px; padding: 18px 22px;
      color: var(--text); text-decoration: none;
      &:hover { color: var(--text); border-color: var(--text); }
    }
    .main { flex: 1 1 240px; display: flex; flex-direction: column; gap: 2px; min-width: 0; }
    .who { font-family: var(--font-display); font-weight: 700; font-size: 19px; }
    .meta { font-size: 14px; color: var(--text-muted); }
    .sponsored { color: var(--primary); font-weight: 600; }
    .mine { font-size: 13px; font-weight: 600; color: var(--text-muted); }
    .mine.todo { color: var(--k-brun); }
    :host-context([data-theme="dark"]) .mine.todo { color: var(--k-safran-clair); }
  `
})
export class ExaminationsComponent implements OnInit {
  private readonly selection = inject(SelectionService);
  private readonly auth = inject(AuthService);

  readonly loading = signal(true);
  readonly dossiers = signal<Dossier[]>([]);

  /** With the date of my own review; the ones still to review first. */
  readonly rows = computed(() => {
    const me = this.auth.userId();
    const rows = this.dossiers().map(d => ({
      dossier: d,
      sent: d.reviews?.find(r => r.examiner.id === me)?.submittedAt ?? null
    }));
    return [...rows.filter(r => !r.sent && r.dossier.status === 'EN_EXAMEN'), ...rows.filter(r => r.sent || r.dossier.status !== 'EN_EXAMEN')];
  });

  ngOnInit(): void {
    this.selection.myExaminations().subscribe({
      next: d => {
        this.dossiers.set(d);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }
}
