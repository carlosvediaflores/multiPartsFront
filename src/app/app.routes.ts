import { Routes } from '@angular/router';
import { NotAuthenticatedGuard } from './auth/guards/not-authenticated.guard';

export const routes: Routes = [
  {
    path: 'auth',
    canActivate: [NotAuthenticatedGuard],
    loadChildren: () =>
      import('./auth/auth.routes').then(m => m.authRoutes),
  },
  {
    path: '',
    loadChildren: () =>
      import('./home/home.routes').then(m => m.homeRoutes),
  },
  {
    path: '**',
    redirectTo: 'auth/login',
  },
];