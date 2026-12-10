import { convertToParamMap } from '@angular/router';
import { filtersFromQuery, PAGE_SIZE } from './freelancers';

describe('filtersFromQuery', () => {
  it('reads the filters from the URL', () => {
    const f = filtersFromQuery(convertToParamMap({
      jobTitle: 'designer', city: 'SOUSSE', skill: 'figma', maxRate: '250', minRating: '4.5',
      available: 'true', sort: 'rateDesc', page: '3'
    }));
    expect(f).toEqual({
      jobTitle: 'designer', city: 'SOUSSE', skill: 'figma', maxRate: 250, minRating: 4.5,
      available: true, sort: 'rateDesc', page: 3, size: PAGE_SIZE
    });
  });

  it('ignores unknown or broken values', () => {
    const f = filtersFromQuery(convertToParamMap({ city: 'PARIS', sort: 'name', maxRate: 'abc', page: '-2' }));
    expect(f.city).toBeNull();
    expect(f.sort).toBe('rating');
    expect(f.maxRate).toBeNull();
    expect(f.page).toBe(0);
    expect(f.available).toBe(false);
  });
});
