import { TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { histogram, percent } from './histogram';
import { ActivityChartComponent } from '../../shared/components/activity-chart/activity-chart';

const now = new Date(2026, 11, 15, 12); // 15 December 2026
const daysAgo = (n: number) => new Date(2026, 11, 15 - n, 10).toISOString();
const items = [
  { date: daysAgo(0), status: 'PENDING' },
  { date: daysAgo(2), status: 'ACCEPTED' },
  { date: daysAgo(6), status: 'REJECTED' },
  { date: daysAgo(10), status: 'PENDING' },
  { date: daysAgo(40), status: 'ACCEPTED' },
  { date: daysAgo(400), status: 'ACCEPTED' },
  { date: null, status: 'PENDING' }
];

describe('Dashboard histogram', () => {
  it('7 days: one bar per day, today last', () => {
    const h = histogram(items, '7d', [], now);
    expect(h.data).toEqual([1, 0, 0, 0, 1, 0, 1]);
    expect(h.total).toBe(3);
  });

  it('30 days: one bar per day over the last 30', () => {
    const h = histogram(items, '30d', [], now);
    expect(h.labels.length).toBe(30);
    expect(h.total).toBe(4);
  });

  it('6 months: one bar per month, older items left out', () => {
    const h = histogram(items, '6m', [], now);
    expect(h.labels.length).toBe(6);
    expect(h.data[5]).toBe(4); // December
    expect(h.data[4]).toBe(1); // November
    expect(h.total).toBe(5);
  });

  it('keeps only the chosen statuses (several for one choice)', () => {
    expect(histogram(items, '6m', ['ACCEPTED'], now).total).toBe(2);
    expect(histogram(items, '30d', ['PENDING', 'REJECTED'], now).total).toBe(3);
  });

  it('percentages: rounded, and none without data', () => {
    expect(percent(1, 3)).toBe(33);
    expect(percent(0, 0)).toBeNull();
  });

  it('the period buttons and the status list filter the chart', () => {
    TestBed.configureTestingModule({ imports: [ActivityChartComponent], providers: [provideTranslateService()] });
    const fixture = TestBed.createComponent(ActivityChartComponent);
    const recent = [
      { date: new Date().toISOString(), status: 'PENDING' },
      { date: new Date(Date.now() - 20 * 86400000).toISOString(), status: 'ACCEPTED' },
      { date: new Date(Date.now() - 20 * 86400000).toISOString(), status: 'PENDING' }
    ];
    fixture.componentRef.setInput('items', recent);
    fixture.componentRef.setInput('titleKey', 'T');
    fixture.componentRef.setInput('totalKey', 'TOTAL');
    fixture.componentRef.setInput('statusFilters', [
      { labelKey: 'PENDING', statuses: ['PENDING'] }, { labelKey: 'ACCEPTED', statuses: ['ACCEPTED'] }
    ]);
    fixture.detectChanges();
    const chart = fixture.componentInstance;
    const el = fixture.nativeElement as HTMLElement;
    expect(chart.chart().total).toBe(3); // 30 days by default

    (el.querySelector('[data-period="7d"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(chart.chart().total).toBe(1);
    expect(el.querySelector('[data-period="7d"]')?.getAttribute('aria-checked')).toBe('true');

    (el.querySelector('[data-period="30d"]') as HTMLButtonElement).click();
    const select = el.querySelector('[data-status-filter]') as HTMLSelectElement;
    select.value = '1';
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(chart.chart().total).toBe(1);
  });
});
