import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { TranslateModule } from '@ngx-translate/core';

/** Public page « À propos »: the problem, the answer, and how it works with the engravings. */
@Component({
  selector: 'app-about',
  standalone: true,
  imports: [RouterLink, MatIconModule, TranslateModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './about.html',
  styleUrl: './about.scss'
})
export class AboutComponent {
  readonly problems = [
    { key: 'YOUTH', icon: 'visibility_off' },
    { key: 'COMPANIES', icon: 'help' },
    { key: 'PLATFORMS', icon: 'public_off' }
  ];
  readonly answers = [
    { key: 'STANDARD', icon: 'rule' },
    { key: 'PEERS', icon: 'groups' },
    { key: 'DINARS', icon: 'payments' },
    { key: 'CARD', icon: 'badge' }
  ];
  readonly steps = [
    { key: 'STEP1', img: 'etape-1-candidature.svg' },
    { key: 'STEP2', img: 'etape-2-standard.svg' },
    { key: 'STEP3', img: 'etape-3-mission.svg' }
  ];
}
