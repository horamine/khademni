import { TestBed } from '@angular/core/testing';
import { DD_MM_YYYY, DdMmYyyyDateAdapter, toLocalIsoDate } from './dd-mm-yyyy-date-adapter';

describe('DdMmYyyyDateAdapter', () => {
  let adapter: DdMmYyyyDateAdapter;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [DdMmYyyyDateAdapter] });
    adapter = TestBed.inject(DdMmYyyyDateAdapter);
  });

  const parse = (text: string) => adapter.parse(text, DD_MM_YYYY);
  const ymd = (d: Date | null) => d && [d.getFullYear(), d.getMonth() + 1, d.getDate()];

  it('reads day first: 10/12/2026 is the 10th of December', () => {
    expect(ymd(parse('10/12/2026'))).toEqual([2026, 12, 10]);
  });

  it('accepts days above 12, which the native adapter rejects', () => {
    expect(ymd(parse('31/12/2026'))).toEqual([2026, 12, 31]);
  });

  it('accepts single digits, dashes, dots and surrounding spaces', () => {
    expect(ymd(parse('5/1/2027'))).toEqual([2027, 1, 5]);
    expect(ymd(parse('05-01-2027'))).toEqual([2027, 1, 5]);
    expect(ymd(parse(' 05.01.2027 '))).toEqual([2027, 1, 5]);
  });

  it('rejects impossible dates instead of rolling them over', () => {
    for (const text of ['31/02/2026', '29/02/2026', '00/01/2026', '12/13/2026']) {
      const date = parse(text);
      expect(date, text).not.toBeNull();
      expect(adapter.isValid(date!), text).toBe(false);
    }
    expect(adapter.isValid(parse('29/02/2028')!)).toBe(true);
  });

  it('rejects text that is not a DD/MM/YYYY date', () => {
    for (const text of ['abc', '2026-12-10', '10/12/26', '10/12']) {
      expect(adapter.isValid(parse(text)!), text).toBe(false);
    }
  });

  it('returns null for an empty input', () => {
    expect(parse('')).toBeNull();
    expect(parse('   ')).toBeNull();
  });

  it('displays dates as DD/MM/YYYY', () => {
    expect(adapter.format(new Date(2027, 0, 5), DD_MM_YYYY)).toBe('05/01/2027');
    expect(adapter.format(new Date(2026, 11, 31), DD_MM_YYYY)).toBe('31/12/2026');
  });
});

describe('toLocalIsoDate', () => {
  it('keeps the local calendar day (no shift through UTC)', () => {
    expect(toLocalIsoDate(new Date(2026, 11, 10))).toBe('2026-12-10');
    expect(toLocalIsoDate(new Date(2027, 0, 1, 0, 0, 0))).toBe('2027-01-01');
    expect(toLocalIsoDate(new Date(2026, 11, 31, 23, 59))).toBe('2026-12-31');
  });
});
