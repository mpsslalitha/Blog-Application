import { TestBed } from '@angular/core/testing';
import { TokenService } from './token.service';

describe('TokenService', () => {
  let service: TokenService;

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    TestBed.configureTestingModule({});
    service = TestBed.inject(TokenService);
  });

  afterEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it('persists remember-me sessions in localStorage', () => {
    service.saveSession(
      'jwt-local',
      { userId: 1, name: 'Jane', email: 'jane@example.com', role: 'ROLE_USER' },
      true
    );

    expect(localStorage.getItem('blogsphere.auth.token')).toBe('jwt-local');
    expect(sessionStorage.getItem('blogsphere.auth.token')).toBeNull();
    expect(service.getUser()?.email).toBe('jane@example.com');
  });

  it('uses sessionStorage when remember-me is false', () => {
    service.saveSession(
      'jwt-session',
      { userId: 2, name: 'Sam', email: 'sam@example.com', role: 'ROLE_USER' },
      false
    );

    expect(sessionStorage.getItem('blogsphere.auth.token')).toBe('jwt-session');
    expect(localStorage.getItem('blogsphere.auth.token')).toBeNull();
  });

  it('clears both storages on logout', () => {
    service.saveSession(
      'jwt-local',
      { userId: 1, name: 'Jane', email: 'jane@example.com', role: 'ROLE_USER' },
      true
    );
    service.clearSession();

    expect(service.getToken()).toBeNull();
    expect(localStorage.getItem('blogsphere.auth.token')).toBeNull();
    expect(sessionStorage.getItem('blogsphere.auth.token')).toBeNull();
  });
});
