
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { catchError, finalize, map, Observable, of, shareReplay, throwError } from 'rxjs';


import {
  AuthResponse,
  CheckTokenResponse,
} from '../interfaces/auth-response.interface';
import { User } from '../interfaces/user.interface';
import { environment } from '../../../environments/environment.development';

type AuthStatus = 'checking' | 'authenticated' | 'not-authenticated';

const baseUrl = environment.apiUrl;

export interface PermissionRequirement {
  urn: string;
  method: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private refreshInProgress$: Observable<boolean> | null = null;
  private readonly _authStatus = signal<AuthStatus>('checking');
  private readonly _user = signal<User | null>(null);
  private readonly _token = signal<string | null>(
    localStorage.getItem('token'),
  );

  // Verificación inicial de la sesión
  checkStatusResource = rxResource({
    stream: () => this.checkStatus(),
  });

  // Estado de autenticación
  authStatus = computed<AuthStatus>(() => this._authStatus());

  user = computed(() => this._user());

  token = computed(() => this._token());

  isAuthenticated = computed(
    () => this._authStatus() === 'authenticated',
  );

  isAdmin = computed(
    () =>
      this._user()?.roles?.some(
        role => role.name === 'admin' && role.isActive,
      ) ?? false,
  );

  // Inicio de sesión
  login(email: string, password: string): Observable<boolean> {
    return this.http
      .post<AuthResponse>(
        `${baseUrl}/auth/login`,
        {
          email: email.trim().toLowerCase(),
          password,
        },
        {
          withCredentials: true,
        },
      )
      .pipe(
        map(response => this.handleLoginSuccess(response)),
        catchError(error => this.handleAuthError(error)),
      );
  }

  // Renovar sesión mediante la cookie HttpOnly
  // Renovación compartida del Access Token
  refresh(): Observable<boolean> {
    if (!this.refreshInProgress$) {
      this.refreshInProgress$ = this.http
        .post<AuthResponse>(
          `${baseUrl}/auth/refresh`,
          {},
          { withCredentials: true },
        )
        .pipe(
          map(response => this.handleLoginSuccess(response)),
          catchError(error => this.handleAuthError(error)),
          finalize(() => {
            this.refreshInProgress$ = null;
          }),
          shareReplay(1),
        );
    }

    return this.refreshInProgress$;
  }

  // Comprobar sesión existente
  // Comprobar y recuperar sesión existente
  checkStatus(): Observable<boolean> {
    const token = this._token();

    // Si no existe Access Token, intentar renovar mediante cookie.
    if (!token) {
      return this.refresh();
    }

    return this.http
      .get<CheckTokenResponse>(`${baseUrl}/auth/check-token`)
      .pipe(
        map(response => this.handleCheckTokenSuccess(response)),
        catchError(error => {
          if (
            error instanceof HttpErrorResponse &&
            error.status === 401
          ) {
            return this.refresh();
          }

          return throwError(() => error);
        }),
      );
  }

  // Cerrar sesión
  // logout(): void {
  //   this._user.set(null);
  //   this._token.set(null);
  //   this._authStatus.set('not-authenticated');

  //   localStorage.removeItem('token');
  // }

  // Procesar login exitoso
  private handleLoginSuccess(response: AuthResponse): boolean {
    const { user, access_token } = response;

    this._user.set(user);
    this._token.set(access_token);
    this._authStatus.set('authenticated');

    localStorage.setItem('token', access_token);

    return true;
  }

  // Procesar validación del token
  private handleCheckTokenSuccess(
    response: CheckTokenResponse,
  ): boolean {
    this._user.set(response.user);
    this._authStatus.set('authenticated');

    // Se conserva el token existente.
    return true;
  }

  // Manejar errores de autenticación
  // private handleAuthError(error: unknown): Observable<boolean> {
  //   if (
  //     error instanceof HttpErrorResponse &&
  //     error.status === 401
  //   ) {
  //     this.logout();
  //     return of(false);
  //   }

  //   // Ante otros errores, no cerrar la sesión.
  //   this._authStatus.set(
  //     this._user() ? 'authenticated' : 'not-authenticated',
  //   );

  //   return throwError(() => error);
  // }


  private handleAuthError(error: unknown): Observable<boolean> {
    if (error instanceof HttpErrorResponse && error.status === 401) {
      this.clearAuthData();
      return of(false);
    }

    this._authStatus.set(
      this._user() ? 'authenticated' : 'not-authenticated',
    );

    return throwError(() => error);
  }
  hasAnyRole(allowedRoles: string[]): boolean {

    const user = this.user();

    if (!user || !user.roles?.length) {
      return false;
    }

    return user.roles.some(role =>
      role.isActive &&
      allowedRoles.includes(role.name)
    );
  }

  // Verificar un permiso específico
  hasPermission(
    urn: string,
    method: string,
  ): boolean {
    const user = this._user();

    if (!user || !user.isActive || !user.roles?.length) {
      return false;
    }

    return user.roles.some(role =>
      role.isActive &&
      role.permissions?.some(permission =>
        permission.isActive &&
        permission.urn === urn &&
        permission.method.toUpperCase() === method.toUpperCase()
      )
    );
  }

  // Verificar si tiene al menos uno de los permisos
  hasAnyPermission(
    permissions: PermissionRequirement[],
  ): boolean {
    return permissions.some(permission =>
      this.hasPermission(permission.urn, permission.method)
    );
  }

  // Verificar si tiene todos los permisos
  hasAllPermissions(
    permissions: PermissionRequirement[],
  ): boolean {
    return permissions.every(permission =>
      this.hasPermission(permission.urn, permission.method)
    );
  }

  logout(): Observable<void> {
    return this.http
      .post<{ message: string }>(
        `${baseUrl}/auth/logout`,
        {},
        { withCredentials: true },
      )
      .pipe(
        map(() => undefined),
        finalize(() => {
          this.clearAuthData();
        }),
      );
  }

  private clearAuthData(): void {
    this._user.set(null);
    this._token.set(null);
    this._authStatus.set('not-authenticated');

    localStorage.removeItem('token');
  }

}