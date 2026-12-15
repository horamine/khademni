import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, Validators, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDatepickerIntl, MatDatepickerModule } from '@angular/material/datepicker';
import { MatSelectModule } from '@angular/material/select';
import { TranslatedDatepickerIntl } from '../../../core/adapters/translated-datepicker-intl';
import { TranslateModule } from '@ngx-translate/core';
import { NotifyService } from '../../../core/services/notify.service';
import { ProjectService } from '../../../core/services/project.service';
import { SelectionService } from '../../../core/services/selection.service';
import { Trade } from '../../../core/models/selection.model';
import { LocalizedPipe } from '../../../shared/pipes/localized.pipe';
import { toLocalIsoDate } from '../../../core/adapters/dd-mm-yyyy-date-adapter';

@Component({
  selector: 'app-create-project',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule, RouterLink,
    MatCardModule, MatFormFieldModule, MatInputModule, MatButtonModule,
    MatIconModule, MatProgressSpinnerModule, MatDatepickerModule, MatSelectModule, TranslateModule, LocalizedPipe
  ],
  // Provided here, not in app.config: the datepicker stays out of the initial bundle.
  providers: [{ provide: MatDatepickerIntl, useClass: TranslatedDatepickerIntl }],
  templateUrl: './create-project.html',
  styleUrl: './create-project.scss'
})
export class CreateProjectComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly projectService = inject(ProjectService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly notify = inject(NotifyService);
  private readonly selection = inject(SelectionService);

  /** Active métiers of Khademni, for the métier of the project. */
  readonly trades = signal<Trade[]>([]);

  readonly loading = signal(false);
  readonly isEdit = signal(false);
  readonly projectId = signal<number | null>(null);
  /** The deadline cannot be in the past. */
  readonly today = new Date();

  form = this.fb.group({
    title: ['', [Validators.required, Validators.minLength(5)]],
    description: ['', [Validators.required, Validators.minLength(20)]],
    budget: [null as number | null, [Validators.required, Validators.min(1)]],
    deadline: [null as Date | null],
    requiredSkills: [''],
    tradeCode: [null as string | null]
  });

  ngOnInit(): void {
    this.selection.trades().subscribe({ next: list => this.trades.set(list.filter(t => t.active)), error: () => this.trades.set([]) });
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.isEdit.set(true);
      this.projectId.set(Number(id));
      this.projectService.getById(Number(id)).subscribe({
        next: (project) => {
          this.form.patchValue({
            title: project.title,
            description: project.description,
            budget: project.budget,
            deadline: project.deadline ? fromIsoDate(project.deadline) : null,
            requiredSkills: project.requiredSkills?.join(', ') ?? '',
            tradeCode: project.tradeCode ?? null
          });
        },
        error: () => {
          this.notify.error('TOAST.PROJECT_NOT_FOUND');
          this.router.navigate(['/client/projects']);
        }
      });
    }
  }

  onSubmit(): void {
    if (this.form.invalid) return;
    this.loading.set(true);
    const raw = this.form.getRawValue();
    const project = {
      title: raw.title!,
      description: raw.description!,
      budget: raw.budget!,
      deadline: raw.deadline ? toLocalIsoDate(raw.deadline) : undefined,
      requiredSkills: this.parseSkills(raw.requiredSkills ?? ''),
      tradeCode: raw.tradeCode ?? null
    };

    const request$ = this.isEdit()
      ? this.projectService.update(this.projectId()!, project)
      : this.projectService.create(project);

    request$.subscribe({
      next: (saved) => {
        this.loading.set(false);
        if (this.isEdit()) this.notify.success('TOAST.PROJECT_UPDATED');
        else this.notify.next('NEXT.DONE.PROJECT', 'NEXT.STEP.SHORTLIST');
        this.router.navigate(['/client/projects', saved.id]);
      },
      error: () => {
        this.loading.set(false);
      }
    });
  }

  private parseSkills(skillsString: string): string[] {
    return skillsString.split(',').map((s) => s.trim()).filter((s) => s.length > 0);
  }
}

/** "2026-12-31" (or a date-time) read as that calendar day, in local time. */
function fromIsoDate(value: string): Date {
  const [y, m, d] = value.slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, d);
}
