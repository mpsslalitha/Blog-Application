import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { NotificationService } from '../services/notification.service';
import { AuthService } from './auth.service';
import { roleGuard } from './role.guard';

describe('roleGuard', () => {
  let router: Router;
  let isAuthenticatedSignal: ReturnType<typeof signal<boolean>>;
  let roleSignal: ReturnType<typeof signal<string>>;
  let notifications: jasmine.SpyObj<NotificationService>;

  beforeEach(() => {
    isAuthenticatedSignal = signal(true);
    roleSignal = signal('ROLE_USER');
    notifications = jasmine.createSpyObj<NotificationService>('NotificationService', ['error']);

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: {
            isAuthenticated: () => isAuthenticatedSignal(),
            user: () => ({
              userId: 1,
              name: 'Test',
              email: 'test@example.com',
              role: roleSignal(),
            }),
          },
        },
        { provide: NotificationService, useValue: notifications },
      ],
    });

    router = TestBed.inject(Router);
  });

  it('allows ADMIN users into admin routes', () => {
    roleSignal.set('ROLE_ADMIN');

    const result = TestBed.runInInjectionContext(() =>
      roleGuard({ data: { roles: ['ADMIN'] } } as never, {} as never)
    );

    expect(result).toBeTrue();
  });

  it('blocks non-admin users and shows a permission toast', () => {
    roleSignal.set('ROLE_USER');

    const result = TestBed.runInInjectionContext(() =>
      roleGuard({ data: { roles: ['ADMIN'] } } as never, {} as never)
    );

    expect(notifications.error).toHaveBeenCalled();
    expect(result).toEqual(router.createUrlTree(['/']));
  });
});
