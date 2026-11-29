import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { authGuard } from './auth.guard';
import { AuthService } from './auth.service';

describe('authGuard', () => {
  let router: Router;
  let isAuthenticatedSignal: ReturnType<typeof signal<boolean>>;

  beforeEach(() => {
    isAuthenticatedSignal = signal(false);

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: {
            isAuthenticated: () => isAuthenticatedSignal(),
          },
        },
      ],
    });

    router = TestBed.inject(Router);
  });

  it('allows activation when authenticated', () => {
    isAuthenticatedSignal.set(true);

    const result = TestBed.runInInjectionContext(() =>
      authGuard({} as never, { url: '/posts/mine' } as never)
    );

    expect(result).toBeTrue();
  });

  it('redirects guests to login with returnUrl', () => {
    isAuthenticatedSignal.set(false);

    const result = TestBed.runInInjectionContext(() =>
      authGuard({} as never, { url: '/posts/mine' } as never)
    );

    expect(result).toEqual(
      router.createUrlTree(['/auth/login'], {
        queryParams: { returnUrl: '/posts/mine' },
      })
    );
  });
});
