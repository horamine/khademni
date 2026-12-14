import { TestBed } from '@angular/core/testing';
import { TranslateService, provideTranslateService } from '@ngx-translate/core';
import { MatchReasonsComponent } from './match-reasons';
import { MatchReason } from '../../../core/models/match.model';
import fr from '../../../../../public/assets/i18n/fr.json';
import ar from '../../../../../public/assets/i18n/ar.json';

describe('MatchReasonsComponent', () => {
  const reasons: MatchReason[] = [
    { code: 'SKILLS', params: { matched: 4, total: 5 }, positive: true },
    { code: 'RATE_IN_BUDGET', params: { rate: 300, budget: 1500 }, positive: true },
    { code: 'UNAVAILABLE', params: {}, positive: false }
  ];

  function render(list: MatchReason[], lang: 'fr' | 'ar') {
    TestBed.configureTestingModule({ imports: [MatchReasonsComponent], providers: [provideTranslateService()] });
    const translate = TestBed.inject(TranslateService);
    translate.setTranslation('fr', fr);
    translate.setTranslation('ar', ar);
    translate.use(lang);
    const fixture = TestBed.createComponent(MatchReasonsComponent);
    fixture.componentRef.setInput('reasons', list);
    fixture.detectChanges();
    return Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('li'));
  }

  it('shows each reason, in French', () => {
    const items = render(reasons, 'fr');
    expect(items.map(li => li.textContent!.replace(/check|remove/, '').trim()))
      .toEqual(['4 compétences sur 5', 'Tarif dans le budget', 'Indisponible']);
    expect(items.map(li => li.classList.contains('positive'))).toEqual([true, true, false]);
  });

  it('says "1 compétence sur 3" in the singular', () => {
    const [li] = render([{ code: 'SKILLS', params: { matched: 1, total: 3 }, positive: false }], 'fr');
    expect(li.textContent).toContain('1 compétence sur 3');
  });

  it('shows each reason, in Arabic', () => {
    const items = render(reasons, 'ar');
    expect(items[0].textContent).toContain('المهارات المطلوبة: 4 من 5');
    expect(items[2].textContent).toContain('غير متاح');
  });
});
