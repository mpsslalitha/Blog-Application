import { Routes } from '@angular/router';

export const ADMIN_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/admin-dashboard/admin-dashboard.page').then((m) => m.AdminDashboardPage),
  },
  {
    path: 'categories',
    loadComponent: () =>
      import('./pages/manage-categories/manage-categories.page').then(
        (m) => m.ManageCategoriesPage
      ),
  },
  {
    path: 'tags',
    loadComponent: () =>
      import('./pages/manage-tags/manage-tags.page').then((m) => m.ManageTagsPage),
  },
];
