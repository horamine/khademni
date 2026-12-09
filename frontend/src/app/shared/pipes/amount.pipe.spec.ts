import { TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { ThemeService } from '../../core/services/theme.service';
import { AmountPipe } from './amount.pipe';

describe('AmountPipe', () => {
  let pipe: AmountPipe;
  let theme: ThemeService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideTranslateService(), AmountPipe],
    });
    theme = TestBed.inject(ThemeService);
    pipe = TestBed.inject(AmountPipe);
  });

  // fr-FR groups thousands with a narrow no-break space (U+202F)
  const frenchSpace = ' ';

  it('formats amounts the French way by default', () => {
    expect(pipe.transform(2600)).toBe(`2${frenchSpace}600`);
    expect(pipe.transform(1250000)).toBe(`1${frenchSpace}250${frenchSpace}000`);
    expect(pipe.transform(950)).toBe('950');
  });

  it('rounds to whole dinars', () => {
    expect(pipe.transform(2600.6)).toBe(`2${frenchSpace}601`);
    expect(pipe.transform(0.4)).toBe('0');
  });

  it('accepts numeric strings', () => {
    expect(pipe.transform('4350')).toBe(`4${frenchSpace}350`);
  });

  it('returns an empty string when there is no amount', () => {
    expect(pipe.transform(null)).toBe('');
    expect(pipe.transform(undefined)).toBe('');
    expect(pipe.transform('')).toBe('');
    expect(pipe.transform('abc')).toBe('');
  });

  it('follows a language switch', () => {
    theme.setLang('ar');
    expect(pipe.transform(4350)).toBe('4.350');
    theme.setLang('fr');
    expect(pipe.transform(4350)).toBe(`4${frenchSpace}350`);
  });
});
