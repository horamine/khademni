import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';
import { AvailabilityStatus } from '../../../core/models/profile.model';

/** "Disponible" / "Bientôt disponible" / "Indisponible" with a coloured dot. */
@Component({
  selector: 'app-availability-pill',
  standalone: true,
  imports: [TranslateModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (status()) {
      <span class="pill" [class]="'pill ' + status()!.toLowerCase()">
        <span class="dot" aria-hidden="true"></span>{{ 'AVAILABILITY.' + status() | translate }}
      </span>
    }
  `,
  styles: [`
    .pill {
      display: inline-flex; align-items: center; gap: 8px;
      padding: 5px 12px; border-radius: 999px; font-size: 13px; font-weight: 600;
      background: var(--surface-2); color: var(--text);
    }
    .dot { width: 8px; height: 8px; border-radius: 50%; background: currentColor; }
    .available { background: #E3F1EA; color: #1F6B4A; }
    .soon { background: #FBEFD6; color: #8A5A0B; }
    .unavailable { background: #ECE7DE; color: var(--k-texte-2); }
  `]
})
export class AvailabilityPillComponent {
  readonly status = input<AvailabilityStatus | null>(null);
}
