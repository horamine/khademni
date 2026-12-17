import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslateModule } from '@ngx-translate/core';
import { filter, finalize, switchMap } from 'rxjs';
import { BANNERS_MAX_ACTIVE, Banner, BannerRequest, BannerTone } from '../../../core/models/social.model';
import { NotifyService } from '../../../core/services/notify.service';
import { UneService } from '../../../core/services/une.service';
import { ConfirmService } from '../../../shared/components/confirm-dialog/confirm-dialog';
import { IconeComponent } from '../../../shared/gravure/icone';
import { BlocComponent } from '../../../shared/identite/bloc';

/** A banner being written: a new one has no id. */
type Brouillon = BannerRequest & { id: number | null };

/** A path of Khademni: one « / », then no space, quote or angle bracket (the server checks it too). */
export const LIEN_INTERNE = /^\/(?![/\\])[A-Za-z0-9/_\-?=&%.#]*$/;

const VIDE: Brouillon = {
  id: null, tone: 'NUIT', kickerFr: '', kickerAr: '', titleFr: '', titleAr: '', textFr: '', textAr: '',
  ctaFr: '', ctaAr: '', link: '/', position: 0, active: false
};

/**
 * « À la une »: the admin writes the banners of the home page and chooses which ones show
 * (5 at most), in which order and in which colour. The Arabic texts are optional.
 */
@Component({
  selector: 'app-admin-une',
  standalone: true,
  imports: [FormsModule, TranslateModule, IconeComponent, BlocComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './admin-une.html',
  styleUrl: './admin-une.scss'
})
export class AdminUneComponent implements OnInit {
  private readonly une = inject(UneService);
  private readonly notify = inject(NotifyService);
  private readonly confirm = inject(ConfirmService);

  readonly max = BANNERS_MAX_ACTIVE;
  readonly tons: BannerTone[] = ['NUIT', 'COBALT', 'SABLE'];
  readonly bannieres = signal<Banner[]>([]);
  readonly chargee = signal(false);
  readonly brouillon = signal<Brouillon | null>(null);
  readonly enCours = signal(false);
  readonly actives = computed(() => this.bannieres().filter(b => b.active).length);
  readonly complet = computed(() => this.actives() >= this.max);

  ngOnInit(): void {
    this.charger();
  }

  charger(): void {
    this.une.all().subscribe({
      next: list => { this.bannieres.set(list); this.chargee.set(true); },
      error: () => this.chargee.set(true)
    });
  }

  nouvelle(): void {
    const position = Math.max(-1, ...this.bannieres().map(b => b.position)) + 1;
    this.brouillon.set({ ...VIDE, position: Math.min(position, 99), active: !this.complet() });
  }

  modifier(b: Banner): void {
    this.brouillon.set({ ...b, kickerAr: b.kickerAr ?? '', titleAr: b.titleAr ?? '', textAr: b.textAr ?? '', ctaAr: b.ctaAr ?? '' });
  }

  lienValide(lien: string): boolean {
    return LIEN_INTERNE.test(lien);
  }

  valide(d: Brouillon): boolean {
    return !!d.kickerFr.trim() && !!d.titleFr.trim() && !!d.textFr.trim() && !!d.ctaFr.trim() && this.lienValide(d.link);
  }

  enregistrer(): void {
    const d = this.brouillon();
    if (!d || !this.valide(d) || this.enCours()) return;
    const { id, ...request } = d;
    this.enCours.set(true);
    (id ? this.une.update(id, request) : this.une.create(request))
      .pipe(finalize(() => this.enCours.set(false)))
      .subscribe({
        next: () => {
          this.brouillon.set(null);
          this.notify.success('KH.UNE.ADMIN.ENREGISTREE');
          this.charger();
        },
        error: () => undefined
      });
  }

  /** Shows or hides a banner on the home page, its texts unchanged. */
  basculer(b: Banner): void {
    if (this.enCours()) return;
    const { id, ...request } = b;
    this.enCours.set(true);
    this.une.update(id, { ...request, active: !b.active })
      .pipe(finalize(() => this.enCours.set(false)))
      .subscribe({
        next: maj => this.bannieres.update(list => list.map(x => (x.id === maj.id ? maj : x))),
        error: () => undefined
      });
  }

  supprimer(b: Banner): void {
    this.confirm.ask({ message: 'KH.UNE.ADMIN.SUPPRIMER_QUESTION', params: { title: b.titleFr }, confirm: 'COMMON.DELETE', danger: true })
      .pipe(filter(Boolean), switchMap(() => this.une.delete(b.id)))
      .subscribe({
        next: () => this.bannieres.update(list => list.filter(x => x.id !== b.id)),
        error: () => undefined
      });
  }
}
