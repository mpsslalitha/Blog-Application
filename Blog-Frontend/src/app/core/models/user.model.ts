export type UserRole = 'USER' | 'ADMIN' | 'ROLE_USER' | 'ROLE_ADMIN';

export interface AuthUser {
  userId: number;
  name: string;
  email: string;
  role: UserRole;
}

export interface AuthResponse {
  token: string | null;
  userId: number;
  name: string;
  email: string;
  role: UserRole;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
}

export function isAdminRole(role: string | null | undefined): boolean {
  if (!role) {
    return false;
  }
  const normalized = role.toUpperCase().replace(/^ROLE_/, '');
  return normalized === 'ADMIN';
}
