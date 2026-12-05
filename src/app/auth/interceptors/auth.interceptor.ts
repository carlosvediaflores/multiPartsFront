
import {
  HttpHandlerFn,
  HttpRequest,
  HttpErrorResponse,
} from '@angular/common/http';

import { inject } from '@angular/core';

import {
  catchError,
  switchMap,
  throwError,
} from 'rxjs';

import { AuthService } from '../services/auth.service';

export function authInterceptor(
  req: HttpRequest<unknown>,
  next: HttpHandlerFn,
) {
  const authService = inject(AuthService);

  // Identificar solicitudes de autenticación.
  const isLoginRequest = req.url.includes('/auth/login');
  const isRefreshRequest = req.url.includes('/auth/refresh');

  // Enviar cookies en las solicitudes al backend.
  const request = req.clone({
    withCredentials: true,
  });

  // No adjuntar Access Token al login ni al refresh.
  const token = authService.token();

  const authReq = token && !isLoginRequest && !isRefreshRequest
    ? request.clone({
        setHeaders: {
          Authorization: `Bearer ${token}`,
        },
      })
    : request;

  return next(authReq).pipe(
    catchError((error: HttpErrorResponse) => {

      // Solo renovar cuando sea un 401 de una petición protegida.
      if (
        error.status !== 401 ||
        isLoginRequest ||
        isRefreshRequest
      ) {
        return throwError(() => error);
      }

      // Compartir la renovación entre peticiones concurrentes.
      return authService.refresh().pipe(
        switchMap(success => {

          if (!success) {
            return throwError(() => error);
          }

          const newToken = authService.token();

          if (!newToken) {
            return throwError(() => error);
          }

          // Reintentar la petición original con el nuevo Access Token.
          const retryReq = req.clone({
            withCredentials: true,
            setHeaders: {
              Authorization: `Bearer ${newToken}`,
            },
          });

          return next(retryReq);
        }),
      );
    }),
  );
}
