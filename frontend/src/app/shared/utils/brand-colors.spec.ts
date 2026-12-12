import { BRAND, CHART_SERIES, roleTone, statusTone } from './brand-colors';

describe('Brand colours', () => {
  it('follow DESIGN.md (no more orange)', () => {
    expect(BRAND.encre).toBe('#0E1530');
    expect(BRAND.cobalt).toBe('#2340A8');
    expect(BRAND.safran).toBe('#E8A320');
    expect(CHART_SERIES).not.toContain('#FF6B35');
  });

  it('give each status a tone', () => {
    expect(statusTone('PENDING')).toBe('pending');
    expect(statusTone('OPEN')).toBe('open');
    expect(statusTone('IN_PROGRESS')).toBe('active');
    expect(statusTone('ACTIVE')).toBe('active');
    expect(statusTone('ACCEPTED')).toBe('success');
    expect(statusTone('COMPLETED')).toBe('success');
    expect(statusTone('REJECTED')).toBe('danger');
    expect(statusTone('CLOSED')).toBe('neutral');
    expect(statusTone(undefined)).toBe('neutral');
    expect(roleTone('FREELANCER')).toBe('open');
    expect(roleTone('ADMIN')).toBe('pending');
  });
});
