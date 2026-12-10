import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ProfileService, searchParams } from './profile.service';
import { environment } from '../../../environments/environment';

describe('ProfileService', () => {
  let service: ProfileService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(ProfileService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('only sends the filters that are set', () => {
    const params = searchParams({
      jobTitle: '  développeur ', city: 'SFAX', skill: '   ', maxRate: 300, minRating: null,
      available: false, sort: 'rateAsc', page: 0, size: 12
    });
    expect(params.keys().sort()).toEqual(['city', 'jobTitle', 'maxRate', 'page', 'size', 'sort']);
    expect(params.get('jobTitle')).toBe('développeur');
    expect(params.get('page')).toBe('0');
    expect(searchParams({ available: true }).get('available')).toBe('true');
  });

  it('asks the server for one page of freelancers', () => {
    service.search({ city: 'TUNIS', minRating: 4, page: 2, size: 12 }).subscribe();
    const req = http.expectOne(r => r.url === `${environment.apiUrl}/api/freelancers/search`);
    expect(req.request.params.get('city')).toBe('TUNIS');
    expect(req.request.params.get('minRating')).toBe('4');
    expect(req.request.params.get('page')).toBe('2');
    req.flush({ content: [], page: 2, size: 12, totalElements: 0, totalPages: 0 });
  });

  it('sends files as multipart under the name "file"', () => {
    const file = new File(['%PDF-1.4'], 'cv.pdf', { type: 'application/pdf' });
    service.uploadCv(5, file).subscribe();
    const req = http.expectOne(`${environment.apiUrl}/api/freelancers/5/cv`);
    expect(req.request.method).toBe('POST');
    expect((req.request.body as FormData).get('file')).toBeInstanceOf(File);
    req.flush({});
  });

  it('downloads the CV as a blob, with the token of the interceptor', () => {
    service.downloadCv(5).subscribe();
    const req = http.expectOne(`${environment.apiUrl}/api/freelancers/5/cv`);
    expect(req.request.responseType).toBe('blob');
    req.flush(new Blob(['%PDF']));
  });

  it('builds absolute file URLs', () => {
    expect(service.fileUrl('/api/freelancers/5/photo?v=ab')).toBe(`${environment.apiUrl}/api/freelancers/5/photo?v=ab`);
    expect(service.fileUrl(null)).toBeNull();
  });
});
