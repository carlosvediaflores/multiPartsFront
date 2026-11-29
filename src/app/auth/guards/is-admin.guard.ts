
import { inject } from '@angular/core';
import { CanMatchFn, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import { AuthService } from '../services/auth.service';

export const IsAdminGuard: CanMatchFn = async () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  const isAuthenticated = await firstValueFrom(
    authService.checkStatus()
  );

  if (!isAuthenticated) {
    return router.createUrlTree(['/auth/login']);
  }

  return authService.isAdmin()
    ? true
    : router.createUrlTree(['/']);
};