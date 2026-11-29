import { inject } from '@angular/core';
import {
  CanMatchFn,
  Router,
} from '@angular/router';

import { firstValueFrom } from 'rxjs';

import { AuthService } from '../services/auth.service';

export const RoleGuard: CanMatchFn = async (route) => {

  const authService = inject(AuthService);
  const router = inject(Router);

  // Verificar autenticación
  const isAuthenticated = await firstValueFrom(
    authService.checkStatus()
  );

  if (!isAuthenticated) {
    return router.createUrlTree(['/auth/login']);
  }

  // Roles permitidos para esta ruta
  const allowedRoles = route.data?.['roles'] as string[] | undefined;

  // Si no se configuraron roles, denegar por seguridad
  if (!allowedRoles?.length) {
    return router.createUrlTree(['/']);
  }

  // Verificar si el usuario tiene al menos uno de los roles permitidos
  const hasPermission = authService.hasAnyRole(allowedRoles);

  return hasPermission
    ? true
    : router.createUrlTree(['/']);
};