import { Component, inject, signal, computed } from '@angular/core';
import { FormBuilder, Validators, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { errorKey } from '../../../core/utils/api-error';
import { NotifyService } from '../../../core/services/notify.service';
import { AuthService } from '../../../core/services/auth.service';
import { LogoComponent } from '../../../shared/components/logo/logo';
import { Role } from '../../../core/models/user.model';

/**
 * Where a new account lands: a freelancer starts with « Mon portfolio » (completion bar and
 * what is missing), the other roles on their dashboard.
 */
export function afterRegisterRoute(role: Role | string | null | undefined, dashboard: string): string {
  return role === Role.FREELANCER ? '/freelancer/portfolio' : dashboard;
}

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    TranslateModule,
    LogoComponent
  ],
  templateUrl: './register.html',
  styleUrl: './register.scss'
})
export class RegisterComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly notify = inject(NotifyService);
  private readonly translate = inject(TranslateService);
  private readonly route = inject(ActivatedRoute);

  readonly loading = signal(false);
  readonly hidePassword = signal(true);
  readonly Role = Role;

  form = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
    role: [this.initialRole(), Validators.required]
  });

  readonly passwordStrength = computed(() => {
    const pw = this.form.get('password')?.value ?? '';
    if (!pw) return 0;
    let score = 0;
    if (pw.length >= 6) score++;
    if (pw.length >= 10) score++;
    if (/[A-Z]/.test(pw)) score++;
    if (/[0-9]/.test(pw)) score++;
    if (/[^A-Za-z0-9]/.test(pw)) score++;
    return score;
  });

  readonly strengthLabel = computed(() => {
    const s = this.passwordStrength();
    if (s <= 1) return 'AUTH.STRENGTH_WEAK';
    if (s === 2) return 'AUTH.STRENGTH_FAIR';
    if (s === 3) return 'AUTH.STRENGTH_GOOD';
    return 'AUTH.STRENGTH_STRONG';
  });

  readonly strengthColor = computed(() => {
    const s = this.passwordStrength();
    if (s <= 1) return 'var(--error)';
    if (s === 2) return 'var(--k-safran)';
    return 'var(--success)';
  });

  /** « Je recrute » et « Publier une mission » arrivent avec ?role=CLIENT. */
  private initialRole(): Role {
    return this.route.snapshot.queryParamMap.get('role') === Role.CLIENT ? Role.CLIENT : Role.FREELANCER;
  }

  get selectedRole(): Role {
    return this.form.get('role')?.value as Role ?? Role.FREELANCER;
  }

  onSubmit(): void {
    if (this.form.invalid) return;
    this.loading.set(true);
    const { name, email, password, role } = this.form.getRawValue();
    this.authService.register({ name: name!, email: email!, password: password!, role: role! }).subscribe({
      next: (authResponse) => {
        this.loading.set(false);
        this.notify.success('TOAST.REGISTER_SUCCESS');
        this.authService.setAuth(authResponse);
        this.router.navigate([afterRegisterRoute(authResponse.role, this.authService.getDashboardRoute())]);
      },
      error: (err) => {
        this.loading.set(false);
        // e.g. BAD_CREDENTIALS, EMAIL_ALREADY_USED, or a network error
        this.notify.error(errorKey(err, this.translate, 'ERRORS.REGISTER_FAILED'));
      }
    });
  }
}

