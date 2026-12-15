import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { AboutComponent } from './about';
import { routes } from '../../app.routes';

describe('« À propos »', () => {
  it('tells the problem, the answer and how it works with the captioned engravings', () => {
    TestBed.configureTestingModule({ imports: [AboutComponent], providers: [provideRouter([]), provideTranslateService()] });
    const fixture = TestBed.createComponent(AboutComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelectorAll('[data-problem]').length).toBe(3);
    expect(Array.from(el.querySelectorAll('[data-answer]')).map(e => e.getAttribute('data-answer')))
      .toEqual(['STANDARD', 'PEERS', 'DINARS', 'CARD']);
    const figures = Array.from(el.querySelectorAll('figure'));
    expect(figures.map(f => f.querySelector('img')?.getAttribute('src'))).toEqual([
      'assets/illustrations/etape-1-candidature.svg', 'assets/illustrations/etape-2-standard.svg',
      'assets/illustrations/etape-3-mission.svg'
    ]);
    expect(figures.every(f => f.querySelector('figcaption'))).toBe(true);
  });

  it('is a public page: no guard on /a-propos', () => {
    const about = routes[0].children!.find(r => r.path === 'a-propos');
    expect(about).toBeDefined();
    expect(about!.canActivate).toBeUndefined();
  });
});
