import { Routes } from '@angular/router';
import { authGuard } from './core/auth/auth.guard';
import { numericPostIdCanMatch } from './core/auth/post-id.matcher';
import { roleGuard } from './core/auth/role.guard';
import { unsavedChangesGuard } from './core/auth/unsaved-changes.guard';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./layouts/public-layout/public-layout.component').then(
        (m) => m.PublicLayoutComponent
      ),
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./features/posts/pages/home/home.page').then((m) => m.HomePage),
      },
      // Writer routes must sit above `posts/:id` so `new` / `mine` are not treated as IDs.
      {
        path: 'posts/new',
        canActivate: [authGuard],
        canDeactivate: [unsavedChangesGuard],
        loadComponent: () =>
          import('./features/posts/pages/create-post/create-post.page').then(
            (m) => m.CreatePostPage
          ),
      },
      {
        path: 'posts/mine',
        canActivate: [authGuard],
        loadComponent: () =>
          import('./features/posts/pages/my-posts/my-posts.page').then((m) => m.MyPostsPage),
      },
      {
        path: 'posts/:id/edit',
        canActivate: [authGuard],
        canMatch: [numericPostIdCanMatch],
        canDeactivate: [unsavedChangesGuard],
        loadComponent: () =>
          import('./features/posts/pages/edit-post/edit-post.page').then(
            (m) => m.EditPostPage
          ),
      },
      {
        path: 'posts/:id',
        canMatch: [numericPostIdCanMatch],
        loadComponent: () =>
          import('./features/posts/pages/post-details/post-details.page').then(
            (m) => m.PostDetailsPage
          ),
      },
      {
        path: 'auth',
        loadChildren: () =>
          import('./features/auth/auth.routes').then((m) => m.AUTH_ROUTES),
      },
    ],
  },
  {
    path: 'admin',
    canActivate: [authGuard, roleGuard],
    data: { roles: ['ADMIN'] },
    loadComponent: () =>
      import('./layouts/admin-layout/admin-layout.component').then(
        (m) => m.AdminLayoutComponent
      ),
    children: [
      {
        path: '',
        loadChildren: () =>
          import('./features/admin/admin.routes').then((m) => m.ADMIN_ROUTES),
      },
    ],
  },
  {
    path: '**',
    loadComponent: () =>
      import('./layouts/public-layout/public-layout.component').then(
        (m) => m.PublicLayoutComponent
      ),
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./features/shell/not-found/not-found.page').then((m) => m.NotFoundPage),
      },
    ],
  },
];
