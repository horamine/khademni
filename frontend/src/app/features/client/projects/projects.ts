import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { FormsModule } from '@angular/forms';
import { TranslateModule } from '@ngx-translate/core';
import { ProjectService } from '../../../core/services/project.service';
import { Project, ProjectStatus } from '../../../core/models/project.model';
import { AmountPipe } from '../../../shared/pipes/amount.pipe';
import { LocalDatePipe } from '../../../shared/pipes/local-date.pipe';
import { NotifyService } from '../../../core/services/notify.service';
import { ConfirmService } from '../../../shared/components/confirm-dialog/confirm-dialog';

@Component({
  selector: 'app-client-projects',
  standalone: true,
  imports: [
    AmountPipe, LocalDatePipe, CommonModule, RouterLink,
    MatCardModule, MatButtonModule, MatIconModule, MatChipsModule,
    MatProgressSpinnerModule, MatFormFieldModule, MatInputModule, MatSelectModule, FormsModule, TranslateModule
  ],
  templateUrl: './projects.html',
  styleUrl: './projects.scss'
})
export class ClientProjectsComponent implements OnInit {
  private readonly projectService = inject(ProjectService);
  private readonly notify = inject(NotifyService);
  private readonly confirm = inject(ConfirmService);

  readonly loading = signal(true);
  readonly deleting = signal<number | null>(null);
  readonly projects = signal<Project[]>([]);
  readonly filteredProjects = signal<Project[]>([]);

  searchTerm = '';
  statusFilter = '';
  readonly ProjectStatus = ProjectStatus;
  readonly statuses = ['', 'OPEN', 'IN_PROGRESS', 'CLOSED', 'COMPLETED', 'CANCELLED'];

  ngOnInit(): void {
    this.loadProjects();
  }

  loadProjects(): void {
    this.loading.set(true);
    this.projectService.getMyProjects().subscribe({
      next: (projects) => {
        this.projects.set(projects);
        this.applyFilters();
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  applyFilters(): void {
    let result = this.projects();
    if (this.searchTerm.trim()) {
      const q = this.searchTerm.toLowerCase();
      result = result.filter(p => p.title.toLowerCase().includes(q) || p.description.toLowerCase().includes(q));
    }
    if (this.statusFilter) {
      result = result.filter(p => p.status === this.statusFilter);
    }
    this.filteredProjects.set(result);
  }

  deleteProject(project: Project): void {
    this.confirm.ask({ message: 'PROJECTS.DELETE_CONFIRM', params: { title: project.title }, confirm: 'COMMON.DELETE', danger: true })
      .subscribe(ok => { if (ok) this.doDelete(project); });
  }

  private doDelete(project: Project): void {
    this.deleting.set(project.id!);
    this.projectService.delete(project.id!).subscribe({
      next: () => {
        this.projects.update(ps => ps.filter(p => p.id !== project.id));
        this.applyFilters();
        this.deleting.set(null);
        this.notify.success('TOAST.PROJECT_DELETED');
      },
      error: () => {
        this.deleting.set(null);
      }
    });
  }

  getStatusColor(status?: string): string {
    switch (status) {
      case 'OPEN': return '#00B894';
      case 'IN_PROGRESS': return '#FF6B35';
      case 'CLOSED': case 'COMPLETED': return '#636E72';
      case 'CANCELLED': return '#E74C3C';
      default: return '#636E72';
    }
  }
}
