import { TestBed } from '@angular/core/testing';
import { Directionality } from '@angular/cdk/bidi';
import { Title } from '@angular/platform-browser';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';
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

describe('ThemeService switching language over the network', () => {
  let http: HttpTestingController;
  let theme: ThemeService;
  let translate: TranslateService;

  beforeEach(() => {
    localStorage.clear();
    document.documentElement.lang = 'fr';
    document.documentElement.dir = 'ltr';
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(), provideHttpClientTesting(),
        provideTranslateService({ fallbackLang: 'fr' }),
        provideTranslateHttpLoader({ prefix: '/i18n/', suffix: '.json' })
      ]
    });
    http = TestBed.inject(HttpTestingController);
    translate = TestBed.inject(TranslateService);
    theme = TestBed.inject(ThemeService);
    http.match('/i18n/fr.json').forEach(r => r.flush({ HELLO: 'Bonjour' }));
  });
  afterEach(() => {
    localStorage.clear();
    document.documentElement.lang = 'fr';
    document.documentElement.dir = 'ltr';
  });

  it('turns the page right to left only once the Arabic texts are there', () => {
    theme.toggleLang();
    // ar.json on its way: still French, still left to right
    expect(document.documentElement.dir).toBe('ltr');
    expect(theme.lang()).toBe('fr');

    http.expectOne('/i18n/ar.json').flush({ HELLO: 'مرحبا' });
    expect(document.documentElement.dir).toBe('rtl');
    expect(theme.lang()).toBe('ar');
    expect(translate.instant('HELLO')).toBe('مرحبا');
  });

  it('stays in French if the Arabic texts cannot be loaded, and loads them on the next try', () => {
    theme.toggleLang();
    http.expectOne('/i18n/ar.json').flush('', { status: 502, statusText: 'Bad Gateway' });
    expect(document.documentElement.dir).toBe('ltr');
    expect(theme.lang()).toBe('fr');
    expect(translate.instant('HELLO')).toBe('Bonjour');

    theme.toggleLang();
    http.expectOne('/i18n/ar.json').flush({ HELLO: 'مرحبا' });
    expect(document.documentElement.dir).toBe('rtl');
    expect(translate.instant('HELLO')).toBe('مرحبا');
  });
});
