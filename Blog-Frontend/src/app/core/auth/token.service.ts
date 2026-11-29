import { Injectable, signal } from '@angular/core';
import { AuthUser } from '../models/user.model';

/**
 * Token storage trade-offs (Bearer JWT backend):
 *
 * - HttpOnly cookies would be strongest against XSS, but this API expects
 *   `Authorization: Bearer <token>` from the client — cookies alone are not enough.
 * - localStorage survives browser restarts (used when "Remember me" is checked).
 * - sessionStorage clears when the tab/window session ends (default).
 *
 * Neither browser storage option is immune to XSS. Mitigate by never logging tokens,
 * avoiding unsafe HTML rendering, and clearing state on logout / 401.
 */
@Injectable({ providedIn: 'root' })
export class TokenService {
  private static readonly TOKEN_KEY = 'blogsphere.auth.token';
  private static readonly USER_KEY = 'blogsphere.auth.user';
  private static readonly PERSIST_KEY = 'blogsphere.auth.persist';

  private readonly tokenSignal = signal<string | null>(null);
  private readonly userSignal = signal<AuthUser | null>(null);

  readonly token = this.tokenSignal.asReadonly();
  readonly user = this.userSignal.asReadonly();

  constructor() {
    this.restore();
  }

  getToken(): string | null {
    return this.tokenSignal();
  }

  getUser(): AuthUser | null {
    return this.userSignal();
  }

  hasToken(): boolean {
    return !!this.tokenSignal();
  }

  /**
   * @param rememberMe When true, prefer localStorage; otherwise sessionStorage.
   */
  saveSession(token: string, user: AuthUser, rememberMe: boolean): void {
    this.clearStorage();

    const storage = rememberMe ? localStorage : sessionStorage;
    storage.setItem(TokenService.TOKEN_KEY, token);
    storage.setItem(TokenService.USER_KEY, JSON.stringify(user));
    localStorage.setItem(TokenService.PERSIST_KEY, rememberMe ? '1' : '0');

    this.tokenSignal.set(token);
    this.userSignal.set(user);
  }

  clearSession(): void {
    this.clearStorage();
    this.tokenSignal.set(null);
    this.userSignal.set(null);
  }

  private restore(): void {
    const persist = localStorage.getItem(TokenService.PERSIST_KEY) === '1';
    const storage = persist ? localStorage : sessionStorage;

    const token = storage.getItem(TokenService.TOKEN_KEY);
    const rawUser = storage.getItem(TokenService.USER_KEY);

    if (!token || !rawUser) {
      // Fallback: check the other storage in case preference flipped.
      const fallback = persist ? sessionStorage : localStorage;
      const fallbackToken = fallback.getItem(TokenService.TOKEN_KEY);
      const fallbackUser = fallback.getItem(TokenService.USER_KEY);
      if (fallbackToken && fallbackUser) {
        this.hydrate(fallbackToken, fallbackUser);
      }
      return;
    }

    this.hydrate(token, rawUser);
  }

  private hydrate(token: string, rawUser: string): void {
    try {
      const user = JSON.parse(rawUser) as AuthUser;
      this.tokenSignal.set(token);
      this.userSignal.set(user);
    } catch {
      this.clearStorage();
    }
  }

  private clearStorage(): void {
    localStorage.removeItem(TokenService.TOKEN_KEY);
    localStorage.removeItem(TokenService.USER_KEY);
    sessionStorage.removeItem(TokenService.TOKEN_KEY);
    sessionStorage.removeItem(TokenService.USER_KEY);
  }
}
