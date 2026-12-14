import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { TranslateModule } from '@ngx-translate/core';
import { distinctUntilChanged, map, switchMap } from 'rxjs';
import { SelectionService } from '../../../../core/services/selection.service';
import { Dossier } from '../../../../core/models/selection.model';
import { DossierWizardComponent } from '../dossier-wizard/dossier-wizard';
import { DossierStatusComponent } from '../../../../shared/components/dossier-status/dossier-status';
import { LocalizedPipe } from '../../../../shared/pipes/localized.pipe';
import { DossierTrackingComponent } from '../dossier-tracking/dossier-tracking';
import { DossierAdmittedComponent } from '../dossier-admitted/dossier-admitted';
import { DossierNotYetComponent } from '../dossier-not-yet/dossier-not-yet';

/**
 * A dossier of the freelancer (/freelancer/selection/dossiers/:id, the link of the
 * notifications): written as a draft, then followed until the decision.
 */
@Component({
  selector: 'app-dossier-page',
  standalone: true,
  imports: [RouterLink, MatIconModule, MatProgressSpinnerModule, TranslateModule, DossierWizardComponent, DossierStatusComponent,
    DossierTrackingComponent, DossierAdmittedComponent, DossierNotYetComponent, LocalizedPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dossier-page.html',
  styleUrl: './dossier-page.scss'
})
export class DossierPageComponent implements OnInit {
  private readonly selection = inject(SelectionService);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  readonly loading = signal(true);
  readonly errorKey = signal<string | null>(null);
  readonly dossier = signal<Dossier | null>(null);

  ngOnInit(): void {
    // A notification may open another dossier while this page is shown
    this.route.paramMap.pipe(
      map(p => Number(p.get('id'))),
      distinctUntilChanged(),
      switchMap(id => {
        this.loading.set(true);
        this.errorKey.set(null);
        return this.selection.dossier(id);
      }),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: d => {
        this.dossier.set(d);
        this.loading.set(false);
      },
      error: (e: HttpErrorResponse) => {
        this.errorKey.set(e.status === 404 ? 'ERRORS.DOSSIER_NOT_FOUND' : e.status === 403 ? 'ERRORS.DOSSIER_NOT_YOURS' : 'ERRORS.SERVER');
        this.loading.set(false);
      }
    });
  }

  onChanged(d: Dossier): void {
    this.dossier.set(d);
  }
}
