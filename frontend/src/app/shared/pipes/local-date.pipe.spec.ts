import { formatLocalDate } from './local-date.pipe';

describe('formatLocalDate', () => {
  it('shows a time sent by the API at the time of Tunis', () => {
    expect(formatLocalDate('2026-12-14T21:40:00+01:00', 'fr-FR', 'time')).toBe('21:40');
    // The same instant written in UTC gives the same hour
    expect(formatLocalDate('2026-12-14T20:40:00Z', 'fr-FR', 'time')).toBe('21:40');
    expect(formatLocalDate('2026-12-14T20:40:00Z', 'fr-FR', 'dateTime')).toBe('14/12/2026 21:40');
  });

  it('moves to the next day in Tunis late in the UTC evening', () => {
    expect(formatLocalDate('2026-12-31T23:30:00Z', 'fr-FR', 'short')).toBe('01/01/2027');
  });

  it('keeps a calendar day as it is', () => {
    expect(formatLocalDate('2026-12-10', 'fr-FR', 'long')).toBe('10 décembre 2026');
    expect(formatLocalDate('2027-02-10', 'fr-FR', 'short')).toBe('10/02/2027');
  });

  it('shows nothing for an empty or invalid value', () => {
    expect(formatLocalDate(null, 'fr-FR')).toBe('');
    expect(formatLocalDate('n/a', 'fr-FR')).toBe('');
  });
});
