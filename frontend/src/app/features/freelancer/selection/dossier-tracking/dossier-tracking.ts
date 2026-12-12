import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { TranslateModule } from '@ngx-translate/core';
import { Dossier } from '../../../../core/models/selection.model';
import { LocalDatePipe } from '../../../../shared/pipes/local-date.pipe';
import { LocalizedPipe } from '../../../../shared/pipes/localized.pipe';
import { ProofViewComponent } from '../../../../shared/components/proof-view/proof-view';
import { trackingStage } from '../dossier-steps';

interface Stage {
  key: 'DEPOSE' | 'EN_EXAMEN' | 'DECISION';
  img: string;
  /** Alt text of the engraving (the story of the boat). */
  alt: string;
  /** Handwritten caption under the engraving. */
  note: string;
}

/**
 * Where the dossier stands: Déposé (the boat on the shore) → En examen (it passes the
 * lighthouse, the standard) → Décision (the island). Engravings of docs/design/illustrations.
 */
@Component({
  selector: 'app-dossier-tracking',
  standalone: true,
  imports: [MatIconModule, TranslateModule, LocalDatePipe, LocalizedPipe, ProofViewComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dossier-tracking.html',
  styleUrl: './dossier-tracking.scss'
})
export class DossierTrackingComponent {
  readonly dossier = input.required<Dossier>();
  /** Show what was sent (hidden on the result screens, which show the feedback instead). */
  readonly showProofs = input(true);

  readonly stages: Stage[] = [
    { key: 'DEPOSE', img: 'etape-1-candidature.svg', alt: 'HOME.STEP1.ALT', note: 'SELECTION.TRACKING.NOTE_DEPOSE' },
    { key: 'EN_EXAMEN', img: 'etape-2-standard.svg', alt: 'HOME.STEP2.ALT', note: 'SELECTION.TRACKING.NOTE_EXAMEN' },
    { key: 'DECISION', img: 'etape-3-mission.svg', alt: 'HOME.STEP3.ALT', note: 'SELECTION.TRACKING.NOTE_DECISION' }
  ];

  /** 0, 1 or 2: the stage reached. */
  readonly current = computed(() => trackingStage(this.dossier().status));
}
