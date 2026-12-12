import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';
import { DossierStatus } from '../../../core/models/selection.model';

/** Status of an admission dossier, as a badge in the colours of DESIGN.md. */
@Component({
  selector: 'app-dossier-status',
  standalone: true,
  imports: [TranslateModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span class="k-badge" [attr.data-status]="status()">{{ 'SELECTION.STATUS.' + status() | translate }}</span>`,
  styles: `
    :host { display: inline-flex; }
    .k-badge {
      display: inline-flex; align-items: center; padding: 4px 12px; border-radius: var(--radius-pill);
      font-size: 13px; font-weight: 600; white-space: nowrap; border: 1.5px solid transparent;
    }
    [data-status="BROUILLON"] { border-color: var(--border); color: var(--text-muted); }
    [data-status="DEPOSE"] { background: var(--k-papier); color: var(--k-encre); }
    [data-status="EN_EXAMEN"] { background: rgba(35, 64, 168, 0.12); color: var(--k-cobalt); }
    [data-status="ADMIS"] { background: var(--k-encre); color: var(--k-creme); }
    [data-status="PAS_ENCORE"] { background: rgba(232, 163, 32, 0.2); color: var(--k-brun); }
    :host-context([data-theme="dark"]) [data-status="EN_EXAMEN"] { color: #8FA6F0; }
    :host-context([data-theme="dark"]) [data-status="ADMIS"] { background: var(--k-creme); color: var(--k-encre); }
    :host-context([data-theme="dark"]) [data-status="PAS_ENCORE"] { color: var(--k-safran-clair); }
  `
})
export class DossierStatusComponent {
  readonly status = input.required<DossierStatus>();
}
