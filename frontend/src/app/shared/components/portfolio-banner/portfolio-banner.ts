import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { TranslateModule } from '@ngx-translate/core';
import { PortfolioStatusService } from '../../../core/services/portfolio-status.service';

/** "Ce qui te manque": on every page while the portfolio is under 80 %. */
@Component({
  selector: 'app-portfolio-banner',
  standalone: true,
  imports: [RouterLink, MatIconModule, TranslateModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (status.belowThreshold() && status.completion(); as c) {
      <aside class="banner kh-verre" role="status" data-portfolio-banner>
        <div class="text">
          <strong>{{ 'PORTFOLIO.BANNER_TITLE' | translate: { percent: c.percent, threshold: c.threshold } }}</strong>
          <span class="missing">
            {{ 'PORTFOLIO.BANNER_MISSING' | translate }}
            @for (item of shown(); track item; let last = $last) {
              <span class="item">{{ 'PROFILE_EDIT.MISSING.' + item | translate }}</span>{{ last ? '' : ('PORTFOLIO.LIST_SEPARATOR' | translate) }}
            }
            @if (more() > 0) { <span>{{ 'PORTFOLIO.BANNER_MORE' | translate: { count: more() } }}</span> }
          </span>
        </div>
        <a class="k-btn k-btn-safran k-btn-sm" routerLink="/freelancer/portfolio">
          {{ 'PORTFOLIO.BANNER_CTA' | translate }}
        </a>
      </aside>
    }
  `,
  styles: [`
    .banner {
      display: flex; align-items: center; justify-content: space-between; gap: 12px 16px; flex-wrap: wrap;
      /* Une carte de verre, en tête du contenu, sous la scène : jamais posée sur la mer */
      margin: 0 0 24px; padding: 14px 20px; border-radius: 24px;
      border-inline-start: 4px solid var(--k-safran);
    }
    .text { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
    strong { color: var(--text); }
    .missing { font-size: 14px; color: var(--text-soft); }
    .item { font-weight: 600; }
    @media (max-width: 600px) { .banner a { width: 100%; } }
  `]
})
export class PortfolioBannerComponent {
  protected readonly status = inject(PortfolioStatusService);
  private readonly missing = computed(() => this.status.completion()?.missing ?? []);
  readonly shown = computed(() => this.missing().slice(0, 3));
  readonly more = computed(() => Math.max(0, this.missing().length - 3));
}
