import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { NotificationService } from '../services/notification.service';
import { AuthService } from './auth.service';
import { TokenService } from './token.service';

function isBackendApiRequest(url: string): boolean {
  return url.startsWith(environment.apiBaseUrl) || url.startsWith('/api');
}

function isAuthEndpoint(url: string): boolean {
  return url.includes('/auth/login') || url.includes('/auth/register');
}

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const tokenService = inject(TokenService);
  const authService = inject(AuthService);
  const notifications = inject(NotificationService);
  const router = inject(Router);

  let request = req;

  if (isBackendApiRequest(req.url) && !req.headers.has('Authorization')) {
    const token = tokenService.getToken();
    if (token) {
      request = req.clone({
        setHeaders: {
          Authorization: `Bearer ${token}`,
        },
      });
    }
  }

  return next(request).pipe(
    catchError((error: unknown) => {
      if (!(error instanceof HttpErrorResponse) || !isBackendApiRequest(request.url)) {
        return throwError(() => error);
      }

      if (error.status === 401 && !isAuthEndpoint(request.url)) {
        const hadSession = !!tokenService.getToken();
        authService.logout(false);
        if (hadSession) {
          notifications.warning('Your session has expired. Please sign in again.');
        }
        const returnUrl = router.url && !router.url.startsWith('/auth/') ? router.url : '/';
        void router.navigate(['/auth/login'], {
          queryParams: { returnUrl },
        });
      }

      return throwError(() => error);
    })
  );
};
