import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { AuthService } from '../../core/services/auth.service';
import { LogoComponent } from '../../shared/components/logo/logo';

interface ExchangeLine {
  who: string;
  said: string;
  /** true quand c'est Khademni qui parle (en cobalt) */
  voice: boolean;
}

interface Step {
  img: string;
  alt: string;
  note: string;
  lines: ExchangeLine[];
  desc: string;
}

/** Page d'accueil, fidèle à docs/design/reference-accueil.html. */
@Component({
  selector: 'app-home',
  standalone: true,
  imports: [RouterLink, TranslateModule, LogoComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './home.html',
  styleUrl: './home.scss'
})
export class HomeComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly steps: Step[] = [
    {
      img: 'etape-1-candidature.svg',
      alt: 'HOME.STEP1.ALT',
      note: 'HOME.STEP1.NOTE',
      lines: [
        { who: 'HOME.WHO_YOU', said: 'HOME.STEP1.YOU', voice: false },
        { who: 'HOME.WHO_KHADEMNI', said: 'HOME.STEP1.KHADEMNI', voice: true }
      ],
      desc: 'HOME.STEP1.DESC'
    },
    {
      img: 'etape-2-standard.svg',
      alt: 'HOME.STEP2.ALT',
      note: 'HOME.STEP2.NOTE',
      lines: [
        { who: 'HOME.WHO_YOU', said: 'HOME.STEP2.YOU', voice: false },
        { who: 'HOME.WHO_KHADEMNI', said: 'HOME.STEP2.KHADEMNI', voice: true }
      ],
      desc: 'HOME.STEP2.DESC'
    },
    {
      img: 'etape-3-mission.svg',
      alt: 'HOME.STEP3.ALT',
      note: 'HOME.STEP3.NOTE',
      lines: [
        { who: 'HOME.WHO_KHADEMNI', said: 'HOME.STEP3.KHADEMNI', voice: true },
        { who: 'HOME.WHO_COMPANY', said: 'HOME.STEP3.COMPANY', voice: false }
      ],
      desc: 'HOME.STEP3.DESC'
    }
  ];

  readonly members = [{ key: 'YASMINE' }, { key: 'MEHDI' }, { key: 'INES' }];

  ngOnInit(): void {
    if (this.authService.isAuthenticated()) {
      this.router.navigate([this.authService.getDashboardRoute()]);
    }
  }
}
