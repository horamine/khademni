import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideTranslateService } from '@ngx-translate/core';
import { PortfolioBannerComponent } from './portfolio-banner';
import { PortfolioStatusService } from '../../../core/services/portfolio-status.service';

function render(percent: number, missing: string[]) {
  TestBed.configureTestingModule({
    imports: [PortfolioBannerComponent],
    providers: [provideRouter([]), provideHttpClient(), provideTranslateService()]
  });
  TestBed.inject(PortfolioStatusService).set({ percent, missing, threshold: 80, publicProfile: percent >= 80 });
  const fixture = TestBed.createComponent(PortfolioBannerComponent);
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

describe('« Ce qui te manque » banner', () => {
  it('shows what is missing under 80 %, with the way to the portfolio', () => {
    const el = render(70, ['PHOTO', 'CV', 'BIO', 'CITY']);
    expect(el.querySelector('[data-portfolio-banner]')).not.toBeNull();
    expect(el.textContent).toContain('PROFILE_EDIT.MISSING.PHOTO');
    expect(el.textContent).toContain('PORTFOLIO.BANNER_MORE');
    expect(el.querySelector('a')?.getAttribute('href')).toBe('/freelancer/portfolio');
  });

  it('disappears at 80 %', () => {
    expect(render(80, ['CV', 'BIO']).querySelector('[data-portfolio-banner]')).toBeNull();
  });
});
