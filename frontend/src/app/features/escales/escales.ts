import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { TranslateModule } from '@ngx-translate/core';
import { Escale, FeedItem } from '../../core/models/escale.model';
import { Role } from '../../core/models/user.model';
import { AuthService } from '../../core/services/auth.service';
import { EscaleService } from '../../core/services/escale.service';
import { SelectionService } from '../../core/services/selection.service';
import { ConfirmService } from '../../shared/components/confirm-dialog/confirm-dialog';
import { EscaleStoryComponent } from '../../shared/components/escale-story/escale-story';
import { EscaleComposerComponent } from './escale-composer';

/**
 * « Les escales », the feed of Khademni: stories of missions told by the members,
 * one at a time and in large. No figure, counter nor ranking anywhere.
 */
@Component({
  selector: 'app-escales',
  standalone: true,
  imports: [MatIconModule, MatProgressSpinnerModule, TranslateModule, EscaleStoryComponent, EscaleComposerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './escales.html',
  styleUrl: './escales.scss'
})
export class EscalesComponent implements OnInit {
  protected readonly auth = inject(AuthService);
  private readonly escales = inject(EscaleService);
  private readonly selection = inject(SelectionService);
  private readonly confirm = inject(ConfirmService);

  readonly items = signal<FeedItem[]>([]);
  readonly loading = signal(true);
  /** The composer is open: a new escale (null) or the one being corrected. */
  readonly composing = signal<{ escale: Escale | null } | null>(null);

  /** Admitted members (founders included) tell their escales; the others read. */
  readonly isMember = computed(() => this.auth.role() === Role.FREELANCER && !!this.selection.myMembership());

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.escales.feed().subscribe({
      next: page => {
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
      this.escales.delete(escale.id).subscribe(() =>
        this.items.update(items => items.filter(i => i.escale?.id !== escale.id)));
    });
  }

  protected replace(escale: Escale): void {
    this.items.update(items => items.map(i => (i.escale?.id === escale.id ? { ...i, escale } : i)));
  }
}
