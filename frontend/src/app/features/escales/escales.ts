import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { TranslateModule } from '@ngx-translate/core';
import { catchError, forkJoin, of } from 'rxjs';
import { Escale, FeedItem } from '../../core/models/escale.model';
import { Role } from '../../core/models/user.model';
import { AuthService } from '../../core/services/auth.service';
import { EscaleService } from '../../core/services/escale.service';
import { ProjectService } from '../../core/services/project.service';
import { ContractService } from '../../core/services/contract.service';
import { ContractStatus } from '../../core/models/application.model';
import { ProjectStatus } from '../../core/models/project.model';
import { SelectionService } from '../../core/services/selection.service';
import { ConfirmService } from '../../shared/components/confirm-dialog/confirm-dialog';
import { EscaleStoryComponent } from '../../shared/components/escale-story/escale-story';
import { EscaleComposerComponent } from './escale-composer';
import { PhareWordComponent } from './phare/phare-word';
import { PortNewsComponent } from './port-news';
import { EscalesAdminComponent } from './escales-admin';
import { CompanyContext, PhareStage, PhareWord, phareWord } from './phare/phare';

/**
 * « Les escales », the feed of Khademni: stories of missions told by the members,
 * one at a time and in large. No figure, counter nor ranking anywhere.
 */
@Component({
  selector: 'app-escales',
  standalone: true,
  imports: [NgTemplateOutlet, MatIconModule, MatProgressSpinnerModule, TranslateModule, EscaleStoryComponent, EscaleComposerComponent, PhareWordComponent,
    PortNewsComponent, EscalesAdminComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './escales.html',
  styleUrl: './escales.scss'
})
export class EscalesComponent implements OnInit {
  protected readonly auth = inject(AuthService);
  private readonly escales = inject(EscaleService);
  private readonly selection = inject(SelectionService);
  private readonly confirm = inject(ConfirmService);
  private readonly projects = inject(ProjectService);
  private readonly contracts = inject(ContractService);

  readonly items = signal<FeedItem[]>([]);
  /** « À la une », chosen by the admin, first of the feed. */
  readonly featured = signal<Escale | null>(null);
  readonly loading = signal(true);
  /** « Le mot du phare », once the stage is known (never for an admin). */
  readonly phare = signal<PhareWord | null>(null);
  /** The composer is open: a new escale (null) or the one being corrected. */
  readonly composing = signal<{ escale: Escale | null } | null>(null);

  /** Admitted members (founders included) tell their escales; the others read. */
  readonly isAdmin = computed(() => this.auth.role() === Role.ADMIN);
  readonly isMember = computed(() => this.auth.role() === Role.FREELANCER && !!this.selection.myMembership());

  ngOnInit(): void {
    this.load();
    this.loadPhare();
  }

  private loadPhare(): void {
    this.escales.phare().subscribe({
      next: ({ stage }) => {
        if (!stage) return;
        if (stage !== 'ENTREPRISE') {
          this.setPhare(stage, null);
          return;
        }
        // A company: its button points to its contract, else its open project, else a new mission
        forkJoin({
          projects: this.projects.getMyProjects().pipe(catchError(() => of([]))),
          contracts: this.contracts.getMine().pipe(catchError(() => of([])))
        }).subscribe(({ projects, contracts }) => {
          const open = projects.filter(p => p.status === ProjectStatus.OPEN && p.id)
            .sort((a, b) => (b.id ?? 0) - (a.id ?? 0))[0];
          this.setPhare(stage, {
            contractInProgress: contracts.some(c => c.status === ContractStatus.PENDING || c.status === ContractStatus.ACTIVE),
            openProjectId: open?.id ?? null
          });
        });
      },
      error: () => undefined
    });
  }

  private setPhare(stage: PhareStage, company: CompanyContext | null): void {
    this.phare.set(phareWord(stage, new Date(), company));
  }

  load(): void {
    this.loading.set(true);
    this.escales.feed().subscribe({
      next: page => {
        this.featured.set(page.featured ?? null);
        this.items.set(page.items);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  write(): void {
    this.composing.set({ escale: null });
  }

  edit(escale: Escale): void {
    this.composing.set({ escale });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  onSaved(escale: Escale): void {
    const editing = this.composing()?.escale;
    this.composing.set(null);
    if (editing) {
      this.replace(escale);
    } else {
      this.items.update(items => [{ type: 'ESCALE', escale }, ...items]);
    }
  }

  remove(escale: Escale): void {
    this.confirm.ask({ message: 'ESCALES.DELETE_CONFIRM', confirm: 'COMMON.DELETE', danger: true }).subscribe(ok => {
      if (!ok) return;
      this.escales.delete(escale.id).subscribe(() => {
        if (this.featured()?.id === escale.id) this.featured.set(null);
        this.items.update(items => items.filter(i => i.escale?.id !== escale.id));
      });
    });
  }

  protected replace(escale: Escale): void {
    if (this.featured()?.id === escale.id) this.featured.set(escale);
    this.items.update(items => items.map(i => (i.escale?.id === escale.id ? { ...i, escale } : i)));
  }

  /** A member who is not the author can be inspired; the others only read. */
  canInspire(e: Escale): boolean {
    return this.isMember() && !e.mine;
  }

  toggleInspired(e: Escale): void {
    this.escales.inspire(e.id, !e.inspiredByMe).subscribe(updated => this.replace(updated));
  }

  hide(e: Escale): void {
    this.escales.hide(e.id, !e.hidden).subscribe(() => this.load());
  }

  feature(e: Escale): void {
    this.escales.feature(e.id, !e.featured).subscribe(() => this.load());
  }
}
