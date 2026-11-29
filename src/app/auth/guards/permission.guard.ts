import { inject } from '@angular/core';
import {
  CanMatchFn,
  Router,
} from '@angular/router';

import { firstValueFrom } from 'rxjs';

import { AuthService, PermissionRequirement } from '../services/auth.service';

export const PermissionGuard: CanMatchFn = async route => {
  const authService = inject(AuthService);
  const router = inject(Router);

  // Comprobar autenticación
  const isAuthenticated = await firstValueFrom(
    authService.checkStatus()
  );

  if (!isAuthenticated) {
    return router.createUrlTree(['/auth/login']);
  }

  // Obtener permisos configurados en la ruta
  const permissions = route.data?.['permissions'] as
    PermissionRequirement[] | undefined;

  // Denegar si la ruta no tiene permisos configurados
  if (!permissions?.length) {
    return router.createUrlTree(['/']);
  }

  // Determinar si requiere todos o solamente uno
  const requireAll = route.data?.['requireAll'] === true;

  const hasAccess = requireAll
    ? authService.hasAllPermissions(permissions)
    : authService.hasAnyPermission(permissions);

  return hasAccess
    ? true
    : router.createUrlTree(['/']);
};