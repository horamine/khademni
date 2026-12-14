import { ChangeDetectionStrategy, Component, OnInit, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { TranslateModule } from '@ngx-translate/core';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { AuthService } from '../../../../core/services/auth.service';
import { ProfileService } from '../../../../core/services/profile.service';
import { SelectionService } from '../../../../core/services/selection.service';
import { Membership } from '../../../../core/models/profile.model';
import { Dossier } from '../../../../core/models/selection.model';
import { MemberCardComponent } from '../../../../shared/components/member-card/member-card';
import { MemberCardDownloadComponent } from '../../../../shared/components/member-card/member-card-download';
import { ReferralCodesComponent } from '../referral-codes/referral-codes';

/** « Mabrouk »: the freelancer is admitted, here is their member card. */
@Component({
  selector: 'app-dossier-admitted',
  standalone: true,
  imports: [RouterLink, MatIconModule, TranslateModule, MemberCardComponent, MemberCardDownloadComponent, ReferralCodesComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dossier-admitted.html',
  styleUrl: './dossier-admitted.scss'
})
export class DossierAdmittedComponent implements OnInit {
  private readonly selection = inject(SelectionService);
  private readonly profiles = inject(ProfileService);
  private readonly auth = inject(AuthService);

  readonly dossier = input.required<Dossier>();
  readonly membership = signal<Membership | null>(null);
  readonly city = signal<string | null>(null);
  readonly userId = this.auth.userId();

  ngOnInit(): void {
    const id = this.auth.userId()!;
    forkJoin({
      // The membership was just created: refresh the cached one (navigation, Postuler buttons)
      membership: this.selection.loadMyMembership(id, true),
      profile: this.profiles.get(id).pipe(catchError(() => of(null)))
    }).subscribe(({ membership, profile }) => {
      this.membership.set(membership);
      this.city.set(profile?.city ?? null);
    });
  }
}
