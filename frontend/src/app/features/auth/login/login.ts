import { Component, inject, signal } from '@angular/core';
import { FormBuilder, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { errorKey } from '../../../core/utils/api-error';
import { NotifyService } from '../../../core/services/notify.service';
import { AuthService } from '../../../core/services/auth.service';
import { SelectionService } from '../../../core/services/selection.service';
import { Role } from '../../../core/models/user.model';
import { LogoComponent } from '../../../shared/components/logo/logo';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    TranslateModule,
    LogoComponent
  ],
  templateUrl: './login.html',
  styleUrl: './login.scss'
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly notify = inject(NotifyService);
  private readonly translate = inject(TranslateService);
  private readonly selection = inject(SelectionService);

  readonly loading = signal(false);
  readonly hidePassword = signal(true);

  form = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]]
  });

  onSubmit(): void {
    if (this.form.invalid) return;
    this.loading.set(true);
    this.authService.login(this.form.getRawValue() as { email: string; password: string }).subscribe({
      next: (auth) => {
        this.notify.success('TOAST.LOGIN_SUCCESS');
        if (auth.role !== Role.FREELANCER) {
          this.loading.set(false);
          this.router.navigate([this.authService.getDashboardRoute()]);
          return;
        }
        // Members land on « Les escales », the feed of Khademni; the others on their dashboard
        this.selection.loadMyMembership(auth.userId).subscribe(membership => {
          this.loading.set(false);
          this.router.navigate([membership ? '/escales' : this.authService.getDashboardRoute()]);
        });
      },
      error: (err) => {
        this.loading.set(false);
        // e.g. BAD_CREDENTIALS, EMAIL_ALREADY_USED, or a network error
        this.notify.error(errorKey(err, this.translate, 'ERRORS.LOGIN_FAILED'));
      }
    });
  }
}

