import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { NavbarComponent } from '../../shared/components/navbar/navbar.component';

@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, NavbarComponent],
  template: `
    <div class="layout">
      <a class="skip-link" href="#main-content">Skip to content</a>
      <app-navbar />
      <div class="admin-shell container">
        <aside class="sidebar surface-card" aria-label="Admin navigation">
          <p class="sidebar-title">Admin</p>
          <a routerLink="/admin" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }">
            Overview
          </a>
          <a routerLink="/admin/categories" routerLinkActive="active">Categories</a>
          <a routerLink="/admin/tags" routerLinkActive="active">Tags</a>
        </aside>
        <main id="main-content" class="content" tabindex="-1">
          <router-outlet />
        </main>
      </div>
    </div>
  `,
  styles: `
    .layout {
      min-height: 100vh;
      display: flex;
      flex-direction: column;
    }

    .content:focus {
      outline: none;
    }

    .admin-shell {
      display: grid;
      grid-template-columns: 12.5rem minmax(0, 1fr);
      gap: 1rem;
      padding-block: 1.15rem;
      flex: 1;
      align-items: start;
    }

    .sidebar {
      align-self: start;
      display: grid;
      gap: 0.2rem;
      padding: 0.75rem;
      position: sticky;
      top: calc(var(--bs-header-height) + 0.85rem);
    }

    .sidebar-title {
      font-size: var(--bs-text-xs);
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: var(--bs-color-text-muted);
      margin-bottom: 0.3rem;
      font-weight: 700;
    }

    .sidebar a {
      color: var(--bs-color-text);
      font-size: var(--bs-text-sm);
      font-weight: 600;
      padding: 0.5rem 0.6rem;
      border-radius: var(--bs-radius-md);
      line-height: 1.2;
    }

    .sidebar a.active,
    .sidebar a:hover {
      background: var(--bs-color-primary-soft);
      color: var(--bs-color-primary);
    }

    @media (max-width: 860px) {
      .admin-shell {
        grid-template-columns: 1fr;
      }

      .sidebar {
        position: static;
        grid-auto-flow: column;
        grid-auto-columns: max-content;
        overflow-x: auto;
        align-items: center;
      }

      .sidebar-title {
        margin: 0 0.5rem 0 0;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminLayoutComponent {}
