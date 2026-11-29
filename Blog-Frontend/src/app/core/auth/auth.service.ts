import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AuthResponse,
  AuthUser,
  LoginRequest,
  RegisterRequest,
  isAdminRole,
} from '../models/user.model';
import { TokenService } from './token.service';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly tokenService = inject(TokenService);
  private readonly router = inject(Router);

  private readonly baseUrl = `${environment.apiBaseUrl}/auth`;

  readonly user = this.tokenService.user;
  readonly isAuthenticated = computed(() => !!this.tokenService.token());
  readonly isAdmin = computed(() => isAdminRole(this.tokenService.user()?.role));

  register(payload: RegisterRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.baseUrl}/register`, payload);
  }

  login(payload: LoginRequest, rememberMe = false): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.baseUrl}/login`, payload).pipe(
      tap((response) => {
        if (!response.token) {
          throw new Error('Login succeeded but no token was returned.');
        }

        const user: AuthUser = {
          userId: response.userId,
          name: response.name,
          email: response.email,
          role: response.role,
        };

        this.tokenService.saveSession(response.token, user, rememberMe);
      })
    );
  }

  logout(navigateToLogin = true): void {
    this.tokenService.clearSession();
    if (navigateToLogin) {
      void this.router.navigate(['/auth/login']);
    }
  }

  getCurrentUser(): AuthUser | null {
    return this.tokenService.getUser();
  }
}
