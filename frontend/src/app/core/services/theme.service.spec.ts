import { TestBed } from '@angular/core/testing';
import { Directionality } from '@angular/cdk/bidi';
import { Title } from '@angular/platform-browser';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';
import { ThemeService } from './theme.service';
import { initLanguage } from '../init/language.initializer';

describe('ThemeService language', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.lang = 'fr';
    document.documentElement.dir = 'ltr';
    TestBed.configureTestingModule({ providers: [provideTranslateService({ fallbackLang: 'fr' })] });
  });

  it('applies the saved language as soon as it is created, before any render', () => {
    localStorage.setItem('lang', 'ar');
    const theme = TestBed.inject(ThemeService);

    expect(theme.lang()).toBe('ar');
    expect(document.documentElement.lang).toBe('ar');
    expect(document.documentElement.dir).toBe('rtl');
    expect(TestBed.inject(Directionality).value).toBe('rtl');
  });

  it('starts in French when nothing is saved', () => {
    TestBed.inject(ThemeService);
    expect(document.documentElement.lang).toBe('fr');
    expect(document.documentElement.dir).toBe('ltr');
  });

  it('remembers the chosen language', () => {
    const theme = TestBed.inject(ThemeService);
    theme.setLang('ar');
    TestBed.tick();
    expect(localStorage.getItem('lang')).toBe('ar');
    expect(document.documentElement.dir).toBe('rtl');
  });

  it('waits for the saved language before the app starts, and translates the title', async () => {
    localStorage.setItem('lang', 'ar');
    const translate = TestBed.inject(TranslateService);
    translate.setTranslation('ar', { APP: { TITLE: 'خدمني', DESCRIPTION: 'وصف' } });

    await TestBed.runInInjectionContext(() => initLanguage());

    expect(translate.getCurrentLang()).toBe('ar');
    expect(TestBed.inject(Title).getTitle()).toBe('خدمني');
  });
});
