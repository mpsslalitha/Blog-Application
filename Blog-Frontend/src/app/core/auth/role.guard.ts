import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { isAdminRole } from '../models/user.model';
import { AuthService } from './auth.service';
import { NotificationService } from '../services/notification.service';

export const roleGuard: CanActivateFn = (route) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const notifications = inject(NotificationService);

  if (!authService.isAuthenticated()) {
    return router.createUrlTree(['/auth/login'], {
      queryParams: { returnUrl: router.url },
    });
  }

  const requiredRoles = (route.data['roles'] as string[] | undefined) ?? ['ADMIN'];
  const userRole = authService.user()?.role ?? '';
  const allowed = requiredRoles.some((role) => {
    const normalizedRequired = role.toUpperCase().replace(/^ROLE_/, '');
    const normalizedUser = userRole.toUpperCase().replace(/^ROLE_/, '');
    return normalizedRequired === normalizedUser || (normalizedRequired === 'ADMIN' && isAdminRole(userRole));
  });

  if (allowed) {
    return true;
  }

  notifications.error("You don't have permission to access this area.");
  return router.createUrlTree(['/']);
};
