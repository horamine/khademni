import { AmountPipe } from '../../../shared/pipes/amount.pipe';
import { BlocComponent } from '../../../shared/identite/bloc';
import { NoteComponent } from '../../../shared/identite/note';
import { IconeComponent } from '../../../shared/gravure';
import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { interval } from 'rxjs';
import { AdminStats, STATS_PERIODS, StatsEvent, StatsPeriod } from '../../../core/models/admin-stats.model';
import { AdminStatsService } from '../../../core/services/admin-stats.service';
import { ConfirmService } from '../../../shared/components/confirm-dialog/confirm-dialog';
import { NotifyService } from '../../../core/services/notify.service';
import { SocialService } from '../../../core/services/social.service';
import { ThemeService } from '../../../core/services/theme.service';
import { FreelancerAvatarComponent } from '../../../shared/components/freelancer-avatar/freelancer-avatar';
import { FunnelChartComponent } from './funnel-chart';
import { REFRESH_MS, relativeTime } from './live-time';
import { SignupChartComponent } from './signup-chart';
import { TradeBarsComponent } from './trade-bars';

/**
 * « Khademni en direct » (/admin/tableau-de-bord), after docs/design/khademni-dashboard-admin.html:
 * 6 tiles, signups per day, the funnel of the selection, projects per métier, recent activity
 * and « À traiter ». Refreshed every 30 s while the tab is visible.
 */
@Component({
  selector: 'app-live-dashboard',
  standalone: true,
  imports: [
    RouterLink, TranslateModule, FreelancerAvatarComponent, SignupChartComponent, FunnelChartComponent, TradeBarsComponent,
    AmountPipe, BlocComponent, NoteComponent, IconeComponent
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './live-dashboard.html',
  styleUrl: './live-dashboard.scss'
})
export class LiveDashboardComponent implements OnInit {
  private readonly statsService = inject(AdminStatsService);
  private readonly social = inject(SocialService);
  private readonly confirm = inject(ConfirmService);
  private readonly notify = inject(NotifyService);
  private readonly translate = inject(TranslateService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly theme = inject(ThemeService);

  protected readonly periods = STATS_PERIODS;
  readonly period = signal<StatsPeriod>('7j');
  readonly stats = signal<AdminStats | null>(null);
  readonly failed = signal(false);
  readonly busyPost = signal<number | null>(null);
  /** Moves the relative times of « Activité récente » on at each refresh. */
  private readonly now = signal(new Date());

  readonly signupsToday = computed(() => {
    const t = this.stats()?.tiles;
    return t ? t.freelancersToday + t.companiesToday : 0;
  });

  readonly updatedAt = computed(() => {
    const s = this.stats();
    if (!s) return '';
    return new Intl.DateTimeFormat(this.theme.locale(), { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      .format(new Date(s.generatedAt));
  });

  readonly nothingToDo = computed(() => {
    const a = this.stats()?.alerts;
    return !!a && !a.lateDossiers.length && !a.lateExaminations.length && !a.reportedPosts.length;
  });

  ngOnInit(): void {
    const asked = this.route.snapshot.queryParamMap.get('periode') as StatsPeriod | null;
    if (asked && STATS_PERIODS.includes(asked)) this.period.set(asked);
    this.load();
    interval(REFRESH_MS).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      if (typeof document === 'undefined' || !document.hidden) this.load();
    });
  }

  load(): void {
    this.statsService.stats(this.period()).subscribe({
      next: s => {
        this.stats.set(s);
        this.failed.set(false);
        this.now.set(new Date());
      },
      error: () => this.failed.set(true)
    });
  }

  choose(period: StatsPeriod): void {
    if (period === this.period()) return;
    this.period.set(period);
    this.router.navigate([], { relativeTo: this.route, queryParams: { periode: period }, replaceUrl: true });
    this.load();
  }

  periodKey(p: StatsPeriod): string {
    return 'LIVE.PERIOD.' + p.toUpperCase();
  }

  eventDetail(e: StatsEvent): string {
    return (this.theme.lang() === 'ar' ? e.detailAr ?? e.detail : e.detail) ?? '';
  }

  eventAge(e: StatsEvent): string {
    return relativeTime(e.at, this.now(), this.theme.locale()) ?? this.translate.instant('LIVE.JUST_NOW');
  }

  /** Names of the late examiners, « Ines et Mehdi » (the list says the others). */
  examiners(): string {
    const names = [...new Set((this.stats()?.alerts.lateExaminations ?? []).map(e => e.examiner).filter((n): n is string => !!n))];
    if (names.length <= 1) return names[0] ?? '';
    const shown = names.slice(0, 3);
    return new Intl.ListFormat(this.theme.locale(), { type: 'conjunction' }).format(shown);
  }

  keepPost(postId: number): void {
    this.busyPost.set(postId);
    this.statsService.keepReportedPost(postId).subscribe({
      next: () => {
        this.busyPost.set(null);
        this.notify.success('LIVE.POST_KEPT');
        this.load();
      },
      error: () => this.busyPost.set(null)
    });
  }

  deletePost(postId: number): void {
    this.confirm.ask({ message: 'LIVE.CONFIRM_DELETE_POST', confirm: 'COMMON.DELETE', danger: true }).subscribe(ok => {
      if (!ok) return;
      this.busyPost.set(postId);
      this.social.deletePost(postId).subscribe({
        next: () => {
          this.busyPost.set(null);
          this.notify.success('LIVE.POST_DELETED');
          this.load();
        },
        error: () => this.busyPost.set(null)
      });
    });
  }
}
