import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslateService, provideTranslateService } from '@ngx-translate/core';
import { RatingStarsComponent } from './rating-stars';

describe('RatingStarsComponent', () => {
  let fixture: ComponentFixture<RatingStarsComponent>;
  let component: RatingStarsComponent;
  let host: HTMLElement;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [RatingStarsComponent],
      providers: [provideTranslateService()],
    }).compileComponents();

    const translate = TestBed.inject(TranslateService);
    translate.setTranslation('fr', {
      RATING: {
        LABEL: 'Note sur 5',
        STAR_ONE: '1 étoile sur 5',
        STAR_MANY: '{{n}} étoiles sur 5',
        SUMMARY: 'Note : {{score}} sur 5',
      },
    });
    translate.use('fr');

    fixture = TestBed.createComponent(RatingStarsComponent);
    component = fixture.componentInstance;
    host = fixture.nativeElement as HTMLElement;
  });

  const buttons = () => Array.from(host.querySelectorAll<HTMLButtonElement>('button'));

  describe('editable', () => {
    beforeEach(() => {
      fixture.componentRef.setInput('readonly', false);
      fixture.componentRef.setInput('score', 3);
      fixture.detectChanges();
    });

    it('renders five real buttons in a named group', () => {
      const group = host.querySelector('[role="group"]');
      expect(group?.getAttribute('aria-label')).toBe('Note sur 5');
      expect(buttons().length).toBe(5);
      // type="button": focusable with Tab, activated with Enter and Space, never submits a form
      buttons().forEach(b => expect(b.type).toBe('button'));
    });

    it('labels each star for screen readers', () => {
      expect(buttons().map(b => b.getAttribute('aria-label'))).toEqual([
        '1 étoile sur 5',
        '2 étoiles sur 5',
        '3 étoiles sur 5',
        '4 étoiles sur 5',
        '5 étoiles sur 5',
      ]);
    });

    it('marks only the current score as pressed', () => {
      expect(buttons().map(b => b.getAttribute('aria-pressed'))).toEqual(['false', 'false', 'true', 'false', 'false']);
    });

    it('hides the icons from screen readers', () => {
      host.querySelectorAll('mat-icon').forEach(icon => expect(icon.getAttribute('aria-hidden')).toBe('true'));
    });

    it('emits the chosen score', () => {
      const emitted: number[] = [];
      component.scoreChange.subscribe(v => emitted.push(v));
      buttons()[4].click();
      buttons()[0].click();
      expect(emitted).toEqual([5, 1]);
    });

    it('fills the stars up to the score', () => {
      const icons = Array.from(host.querySelectorAll('mat-icon')).map(i => i.textContent?.trim());
      expect(icons).toEqual(['star', 'star', 'star', 'star_border', 'star_border']);
    });
  });

  describe('read-only', () => {
    beforeEach(() => {
      fixture.componentRef.setInput('readonly', true);
      fixture.componentRef.setInput('score', 4.5);
      fixture.detectChanges();
    });

    it('is a single image with a spoken summary in the active language', () => {
      const image = host.querySelector('.stars-row');
      expect(image?.getAttribute('role')).toBe('img');
      expect(image?.getAttribute('aria-label')).toBe('Note : 4,5 sur 5');
    });

    it('offers nothing to click', () => {
      const emitted: number[] = [];
      component.scoreChange.subscribe(v => emitted.push(v));
      expect(buttons().length).toBe(0);
      component.onStarClick(2);
      expect(emitted).toEqual([]);
    });
  });
});
