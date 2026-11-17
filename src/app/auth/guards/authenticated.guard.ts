

// authenticated.guard.ts
import { inject } from '@angular/core';
import { CanMatchFn, Router } from '@angular/router';

import { firstValueFrom } from 'rxjs';
import { AuthService } from '../services/auth.service';

export const AuthenticatedGuard: CanMatchFn = async () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  const isAuthenticated = await firstValueFrom(authService.checkStatus());

  console.log('AuthenticatedGuard:', isAuthenticated);

  return isAuthenticated
    ? true
    : router.createUrlTree(['/auth/login']);
};