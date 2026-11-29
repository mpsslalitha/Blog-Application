import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import {
  LucideAngularModule,
  LogOut,
  Menu,
  Moon,
  PenSquare,
  Search,
  Sun,
  X,
} from 'lucide-angular';
import { AuthService } from '../../../core/auth/auth.service';
import { ThemeService } from '../../../core/services/theme.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, LucideAngularModule],
  templateUrl: './navbar.component.html',
  styleUrl: './navbar.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NavbarComponent {
  readonly authService = inject(AuthService);
  readonly themeService = inject(ThemeService);

  readonly mobileOpen = signal(false);
  readonly isAuthenticated = this.authService.isAuthenticated;
  readonly isAdmin = this.authService.isAdmin;
  readonly userName = computed(() => this.authService.user()?.name ?? null);

  readonly menuIcon = Menu;
  readonly closeIcon = X;
  readonly sunIcon = Sun;
  readonly moonIcon = Moon;
  readonly searchIcon = Search;
  readonly writeIcon = PenSquare;
  readonly logoutIcon = LogOut;

  toggleMobile(): void {
    this.mobileOpen.update((open) => !open);
  }

  closeMobile(): void {
    this.mobileOpen.set(false);
  }

  logout(): void {
    this.closeMobile();
    this.authService.logout(true);
  }
}
