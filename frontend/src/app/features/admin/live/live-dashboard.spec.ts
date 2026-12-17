import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { TranslateService, provideTranslateService } from '@ngx-translate/core';
import fr from '../../../../../public/assets/i18n/fr.json';
import { provideToastr } from 'ngx-toastr';
import { AdminStats } from '../../../core/models/admin-stats.model';
import { labelIndexes, linePoints, niceMax, pathOf, stepPercent, ticks } from './chart-math';
import { FunnelChartComponent } from './funnel-chart';
import { LiveDashboardComponent } from './live-dashboard';
import { REFRESH_MS, relativeTime } from './live-time';
import { SignupChartComponent } from './signup-chart';
import { environment } from '../../../../environments/environment';

const api = environment.apiUrl;

function stats(extra: Partial<AdminStats> = {}): AdminStats {
  return {
    periode: '7j', generatedAt: '2026-12-15T14:32:10+01:00', projectsAvailable: true,
    tiles: {
      connectedNow: 14, freelancersToday: 7, companiesToday: 2, admittedMembers: 58,
      dossiersToExamine: 23, dossiersOver48h: 4, openProjects: 31, contractsInProgress: 12, protectedAmount: 18400
    },
    signups: [
      { date: '2026-12-13', freelancers: 3, companies: 1 },
      { date: '2026-12-14', freelancers: 8, companies: 2 },
      { date: '2026-12-15', freelancers: 13, companies: 3 }
    ],
    funnel: { signedUp: 412, dossierStarted: 236, deposited: 141, admitted: 58 },
    projectsByTrade: [{ code: 'FRONTEND_DEV', nameFr: 'Développeur front-end', nameAr: 'مطوّر واجهات أمامية', count: 34 }],
    events: [{ type: 'DOSSIER_DEPOSITED', at: '2026-12-15T14:30:00+01:00', name: 'Salma Ben Ali', detail: 'Développeur front-end', detailAr: null, link: '/admin/selection/dossiers/4' }],
    alerts: {
      lateDossiers: [{ dossierId: 4, candidate: 'Salma Ben Ali', status: 'DEPOSE', submittedAt: '2026-12-12T10:00:00+01:00' }],
      lateExaminations: [],
      reportedPosts: [{ postId: 9, author: 'Aziz', excerpt: 'Hors sujet', reports: 2, lastReportAt: null }]
    },
    ...extra
  };
}

function providers() {
  return [provideHttpClient(), provideHttpClientTesting(), provideRouter([]), provideTranslateService(), provideToastr()];
}

describe('chart maths', () => {
  it('rounds the top of the axis and splits it in four', () => {
    expect(niceMax(0)).toBe(4);
    expect(niceMax(13)).toBe(20);
    expect(niceMax(57)).toBe(100);
    expect(niceMax(200)).toBe(200);
    expect(ticks(20)).toEqual([0, 5, 10, 15, 20]);
  });

  it('places the first value on the left and zero at the bottom', () => {
    const points = linePoints([0, 10, 20], 20, { x: 40, y: 16, w: 588, h: 210 });
    expect(points[0]).toEqual({ x: 40, y: 226 });
    expect(points[2]).toEqual({ x: 628, y: 16 });
    expect(pathOf(points)).toBe('M40 226 L334 121 L628 16');
  });

  it('gives each step of the funnel its share of the step before', () => {
    expect(stepPercent(236, 412)).toBe(57);
    expect(stepPercent(5, null)).toBeNull();
    expect(stepPercent(0, 0)).toBeNull();
  });

  it('writes the first and last dates under the axis', () => {
    expect(labelIndexes(30)).toEqual([0, 10, 19, 29]);
    expect(labelIndexes(3)).toEqual([0, 1, 2]);
  });
});

describe('relativeTime', () => {
  const now = new Date('2026-12-15T14:40:00Z');
  it('says « à l\'instant » under a minute, then minutes, hours and days', () => {
    expect(relativeTime('2026-12-15T14:39:30Z', now, 'fr-TN')).toBeNull();
    expect(relativeTime('2026-12-15T14:37:00Z', now, 'fr-TN')).toContain('3');
    expect(relativeTime('2026-12-15T12:40:00Z', now, 'fr-TN')).toContain('2');
    expect(relativeTime('2026-12-13T14:40:00Z', now, 'fr-TN')).toBeTruthy();
  });
});

describe('charts', () => {
  it('draws one bar per step of the funnel with the share of the step before', () => {
    TestBed.configureTestingModule({ imports: [FunnelChartComponent], providers: providers() });
    const fixture = TestBed.createComponent(FunnelChartComponent);
    fixture.componentRef.setInput('funnel', stats().funnel);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelectorAll('rect').length).toBe(4);
    expect(el.querySelectorAll('.percent').length).toBe(3);
  });

  it('draws the two series with their name at the end of the line and a tooltip on hover', () => {
    TestBed.configureTestingModule({ imports: [SignupChartComponent], providers: providers() });
    const fixture = TestBed.createComponent(SignupChartComponent);
    fixture.componentRef.setInput('days', stats().signups);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const paths = [...el.querySelectorAll('path')].map(p => p.getAttribute('stroke'));
    expect(paths).toEqual(['#C98309', '#4169DD']);
    const ends = [...el.querySelectorAll('text.end')].map(t => t.textContent!.trim());
    expect(ends).toEqual(['LIVE.FREELANCES 13', 'LIVE.COMPANIES 3']);
    el.querySelectorAll('rect')[1].dispatchEvent(new MouseEvent('mouseenter'));
    fixture.detectChanges();
    expect(el.querySelector('.tip')!.textContent).toContain('8');
  });
});

describe('LiveDashboardComponent', () => {
  it('shows the 6 tiles and the alerts, and refreshes every 30 seconds', () => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({ imports: [LiveDashboardComponent], providers: providers() });
    const fixture = TestBed.createComponent(LiveDashboardComponent);
    fixture.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    http.expectOne(`${api}/api/admin/stats?periode=7j`).flush(stats());
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelectorAll('.tile').length).toBe(6);
    expect(el.querySelector('.live-dot')).not.toBeNull();
    expect([...el.querySelectorAll('.tile-value')].map(v => v.textContent!.trim())).toEqual(['14', '9', '58', '23', '31', '12']);
    expect(el.querySelectorAll('.todo .alert').length).toBe(2);

    vi.advanceTimersByTime(REFRESH_MS);
    http.expectOne(`${api}/api/admin/stats?periode=7j`).flush(stats());
    vi.useRealTimers();
  });

  it('lays the lighthouse in the frame: engraved tiles, the late dossiers as a note, blocks in two columns', () => {
    TestBed.configureTestingModule({ imports: [LiveDashboardComponent], providers: providers() });
    const t = TestBed.inject(TranslateService);
    t.setTranslation('fr', fr);
    t.use('fr');
    const fixture = TestBed.createComponent(LiveDashboardComponent);
    fixture.detectChanges();
    TestBed.inject(HttpTestingController).expectOne(`${api}/api/admin/stats?periode=7j`).flush(stats());
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const tuiles = [...el.querySelectorAll('.kh-chiffres .kh-tuile')];
    expect(tuiles.length).toBe(6);
    expect(tuiles.slice(1).every(x => x.querySelector('.kh-tuile-tete kh-icone'))).toBe(true);
    expect(tuiles[5].querySelector('.kh-tuile-sous')!.textContent!.replace(/\s+/g, ' ').trim()).toBe('18 400 DT protégés');
    expect(tuiles[3].querySelector('.kh-tuile-sous.alerte')).not.toBeNull();
    expect(el.querySelector('kh-note')!.textContent).toContain('4 dossier(s) attendent depuis 48 h');
    expect(el.querySelectorAll('.kh-principal > kh-bloc').length).toBe(3);
    expect([...el.querySelectorAll('.kh-colonne > kh-bloc')].map(b => b.classList.contains('todo'))).toEqual([true, false]);
    expect(el.querySelector('.periods')!.classList).toContain('kh-onglets');
  });

  it('reloads with the period chosen', () => {
    TestBed.configureTestingModule({ imports: [LiveDashboardComponent], providers: providers() });
    const fixture = TestBed.createComponent(LiveDashboardComponent);
    fixture.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    http.expectOne(`${api}/api/admin/stats?periode=7j`).flush(stats());
    fixture.detectChanges();
    const buttons = (fixture.nativeElement as HTMLElement).querySelectorAll('.periods button');
    (buttons[2] as HTMLButtonElement).click();
    http.expectOne(`${api}/api/admin/stats?periode=6m`).flush(stats({ periode: '6m' }));
    fixture.detectChanges();
    expect(buttons[2].getAttribute('aria-pressed')).toBe('true');
  });

  it('shows a dash when project-service does not answer', () => {
    TestBed.configureTestingModule({ imports: [LiveDashboardComponent], providers: providers() });
    const fixture = TestBed.createComponent(LiveDashboardComponent);
    fixture.detectChanges();
    const base = stats();
    TestBed.inject(HttpTestingController).expectOne(`${api}/api/admin/stats?periode=7j`).flush(stats({
      projectsAvailable: false, projectsByTrade: [],
      tiles: { ...base.tiles, connectedNow: null, openProjects: null, contractsInProgress: null, protectedAmount: null }
    }));
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.notice')).not.toBeNull();
    expect(el.querySelectorAll('.tile-value')[0].textContent!.trim()).toBe('—');
  });
});
