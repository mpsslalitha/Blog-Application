import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';

@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [RouterLink],
  template: `
    <footer class="footer">
      <div class="container footer-inner">
        <div>
          <p class="brand">BlogSphere</p>
          <p class="tagline">A modern editorial space for thoughtful writing.</p>
        </div>
        <nav aria-label="Footer">
          <a routerLink="/">Home</a>
          @if (isAuthenticated()) {
            <a routerLink="/posts/mine">My Posts</a>
            <a routerLink="/posts/new">Write</a>
            <button type="button" class="text-link" (click)="logout()">Log out</button>
          } @else {
            <a routerLink="/auth/login">Log in</a>
            <a routerLink="/auth/register">Register</a>
          }
        </nav>
      </div>
    </footer>
  `,
  styles: `
    .footer {
      margin-top: auto;
      border-top: 1px solid var(--bs-color-border);
      background: color-mix(in srgb, var(--bs-color-surface) 88%, transparent);
    }

    .footer-inner {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: flex-start;
      gap: var(--bs-space-5);
      padding-block: var(--bs-space-6);
    }

    .brand {
      font-family: var(--bs-font-display);
      font-size: 1.15rem;
      font-weight: 700;
      margin-bottom: 0.4rem;
      letter-spacing: -0.02em;
    }

    .tagline {
      color: var(--bs-color-text-muted);
      font-size: var(--bs-text-sm);
      max-width: 24rem;
      line-height: var(--bs-leading-relaxed);
    }

    nav {
      display: flex;
      gap: 0.35rem 1.15rem;
      flex-wrap: wrap;
      align-items: center;
      padding-top: 0.15rem;
    }

    nav a,
    .text-link {
      color: var(--bs-color-text-muted);
      font: inherit;
      font-size: var(--bs-text-sm);
      font-weight: 600;
      background: none;
      border: 0;
      padding: 0;
      cursor: pointer;
    }

    nav a:hover,
    .text-link:hover {
      color: var(--bs-color-primary);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FooterComponent {
  private readonly authService = inject(AuthService);
  readonly isAuthenticated = this.authService.isAuthenticated;

  logout(): void {
    this.authService.logout(true);
  }
}
