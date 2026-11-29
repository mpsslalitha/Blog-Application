import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { authInterceptor } from './auth.interceptor';
import { TokenService } from './token.service';

describe('authInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let tokenService: TokenService;

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });

    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
    tokenService = TestBed.inject(TokenService);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
    sessionStorage.clear();
  });

  it('attaches Authorization bearer token to API requests', () => {
    tokenService.saveSession(
      'abc.jwt.token',
      { userId: 1, name: 'Jane', email: 'jane@example.com', role: 'ROLE_USER' },
      false
    );

    http.get(`${environment.apiBaseUrl}/posts`).subscribe();

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/posts`);
    expect(req.request.headers.get('Authorization')).toBe('Bearer abc.jwt.token');
    req.flush([]);
  });

  it('does not overwrite an existing Authorization header', () => {
    tokenService.saveSession(
      'abc.jwt.token',
      { userId: 1, name: 'Jane', email: 'jane@example.com', role: 'ROLE_USER' },
      false
    );

    http
      .get(`${environment.apiBaseUrl}/posts`, {
        headers: { Authorization: 'Bearer custom' },
      })
      .subscribe();

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/posts`);
    expect(req.request.headers.get('Authorization')).toBe('Bearer custom');
    req.flush([]);
  });

  it('attaches the bearer token to multipart uploads without setting Content-Type', () => {
    tokenService.saveSession(
      'abc.jwt.token',
      { userId: 1, name: 'Jane', email: 'jane@example.com', role: 'ROLE_USER' },
      false
    );

    const body = new FormData();
    body.append('file', new File(['img'], 'beach.png', { type: 'image/png' }));
    http.post(`${environment.apiBaseUrl}/posts/3/images`, body).subscribe();

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/posts/3/images`);
    expect(req.request.headers.get('Authorization')).toBe('Bearer abc.jwt.token');
    expect(req.request.headers.has('Content-Type')).toBeFalse();
    expect(req.request.body instanceof FormData).toBeTrue();
    req.flush({});
  });

  it('clears session on 401 for non-auth API requests', () => {
    tokenService.saveSession(
      'abc.jwt.token',
      { userId: 1, name: 'Jane', email: 'jane@example.com', role: 'ROLE_USER' },
      false
    );

    http.get(`${environment.apiBaseUrl}/posts/my-posts`).subscribe({
      error: () => undefined,
    });

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/posts/my-posts`);
    req.flush({ status: 401, message: 'Unauthorized', timestamp: '' }, { status: 401, statusText: 'Unauthorized' });

    expect(tokenService.getToken()).toBeNull();
  });
});
