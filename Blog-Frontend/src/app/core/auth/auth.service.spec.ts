import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';
import { TokenService } from './token.service';

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;
  let tokenService: TokenService;

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();

    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [AuthService, TokenService, provideRouter([])],
    });

    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
    tokenService = TestBed.inject(TokenService);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
    sessionStorage.clear();
  });

  it('stores token and user on successful login', () => {
    service.login({ email: 'jane@example.com', password: 'password123' }, true).subscribe();

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/auth/login`);
    expect(req.request.method).toBe('POST');
    req.flush({
      token: 'jwt-token',
      userId: 7,
      name: 'Jane',
      email: 'jane@example.com',
      role: 'ROLE_USER',
    });

    expect(tokenService.getToken()).toBe('jwt-token');
    expect(tokenService.getUser()?.userId).toBe(7);
    expect(service.isAuthenticated()).toBeTrue();
  });

  it('registers without storing a session token', () => {
    service
      .register({ name: 'Jane', email: 'jane@example.com', password: 'password123' })
      .subscribe((response) => {
        expect(response.token).toBeNull();
      });

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/auth/register`);
    expect(req.request.method).toBe('POST');
    req.flush({
      token: null,
      userId: 7,
      name: 'Jane',
      email: 'jane@example.com',
      role: 'USER',
    });

    expect(tokenService.getToken()).toBeNull();
    expect(service.isAuthenticated()).toBeFalse();
  });

  it('clears session on logout', () => {
    tokenService.saveSession(
      'jwt-token',
      { userId: 1, name: 'Jane', email: 'jane@example.com', role: 'ROLE_USER' },
      true
    );

    service.logout(false);

    expect(tokenService.getToken()).toBeNull();
    expect(service.isAuthenticated()).toBeFalse();
  });
});
