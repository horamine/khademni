import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { TranslateService, provideTranslateService } from '@ngx-translate/core';
import { errorKey } from './api-error';

describe('errorKey', () => {
  let translate: TranslateService;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideTranslateService()] });
    translate = TestBed.inject(TranslateService);
    translate.setTranslation('fr', {
      ERRORS: { CONTRACT_DATES_INVALID: 'La date de fin doit être après la date de début.' },
    });
    translate.use('fr');
  });

  const response = (status: number, body: unknown) => new HttpErrorResponse({ status, error: body });

  it('uses the translation of the code sent by the backend', () => {
    const error = response(400, { status: 400, code: 'CONTRACT_DATES_INVALID', message: 'La date de fin…' });
    expect(errorKey(error, translate)).toBe('ERRORS.CONTRACT_DATES_INVALID');
  });

  it('falls back to a generic message when the code is unknown or missing', () => {
    expect(errorKey(response(400, { code: 'SOMETHING_NEW' }), translate)).toBe('ERRORS.BAD_REQUEST');
    expect(errorKey(response(403, null), translate)).toBe('ERRORS.ACCESS_DENIED');
    expect(errorKey(response(502, 'Bad Gateway'), translate)).toBe('ERRORS.SERVER');
  });

  it('prefers the caller fallback to the generic message', () => {
    expect(errorKey(response(400, {}), translate, 'ERRORS.LOGIN_FAILED')).toBe('ERRORS.LOGIN_FAILED');
  });

  it('reports an unreachable server as a network error', () => {
    expect(errorKey(response(0, null), translate, 'ERRORS.LOGIN_FAILED')).toBe('ERRORS.NETWORK');
  });

  it('ignores codes that are not plain identifiers', () => {
    expect(errorKey(response(400, { code: '../../x' }), translate)).toBe('ERRORS.BAD_REQUEST');
  });
});
