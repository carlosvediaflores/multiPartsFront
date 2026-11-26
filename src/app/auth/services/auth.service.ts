/* import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';

import { catchError, map, Observable, of, tap } from 'rxjs';
import { rxResource } from '@angular/core/rxjs-interop';

import { AuthResponse } from '../interfaces/auth-response.interface';
import { User } from '../interfaces/user.interface';
import { environment } from '../../../environments/environment.development';


type AuthStatus = 'checking' | 'authenticated' | 'not-authenticated';
const baseUrl = environment.apiUrl;

@Injectable({ providedIn: 'root' })
export class AuthService {
  private _authStatus = signal<AuthStatus>('checking');
  private _user = signal<User | null>(null);
  private _token = signal<string | null>(localStorage.getItem('token'));

  private http = inject(HttpClient);

  checkStatusResource = rxResource({
    stream: () => this.checkStatus(),
  });

  authStatus = computed<AuthStatus>(() => {
    if (this._authStatus() === 'checking') return 'checking';

    if (this._user()) {
      return 'authenticated';
    }

    return 'not-authenticated';
  });
  

  user = computed(() => this._user());
  token = computed(this._token);
  isAdmin = computed(() => this._user()?.roles?.some((role) => role.name === 'admin') ?? false);

  login(email: string, password: string): Observable<boolean> {
    return this.http
      .post<AuthResponse>(`${baseUrl}/users/login`, {
        email: email,
        password: password,
      })
      .pipe(
        map((resp) => this.handleAuthSuccess(resp)),
        catchError((error: any) => this.handleAuthError(error))
      );
  }

  checkStatus(): Observable<boolean> {
    const token = localStorage.getItem('token');
    if (!token) {
      this.logout();
      return of(false);
    }

    return this.http
      .get<any>(`${baseUrl}/users/checkToken`, {
        // headers: {
        //   Authorization: `Bearer ${token}`,
        // },
      })
      .pipe(
        map((resp) => this.handleAuthSuccess(resp)),
        catchError((error: any) => this.handleAuthError(error))
      );
  }

  logout() {
    this._user.set(null);
    this._token.set(null);
    this._authStatus.set('not-authenticated');

    localStorage.removeItem('token');
  }

  private handleAuthSuccess({ token, user }: AuthResponse) {
    this._user.set(user);
    this._authStatus.set('authenticated');
    this._token.set(token);

    localStorage.setItem('token', token);

    return true;
  }

  private handleAuthError(error: any) {
    this.logout();
    return of(false);
  }
}
 */
import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { catchError, map, Observable, of } from 'rxjs';


import {
  AuthResponse,
  CheckTokenResponse,
} from '../interfaces/auth-response.interface';
import { User } from '../interfaces/user.interface';
import { environment } from '../../../environments/environment.development';

type AuthStatus = 'checking' | 'authenticated' | 'not-authenticated';

const baseUrl = environment.apiUrl;

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);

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
      .post<AuthResponse>(`${baseUrl}/auth/login`, {
        email: email.trim().toLowerCase(),
        password,
      })
      .pipe(
        map(response => this.handleLoginSuccess(response)),
        catchError(error => this.handleAuthError(error)),
      );
  }

  // Comprobar sesión existente
  checkStatus(): Observable<boolean> {
    const token = this._token();

    if (!token) {
      this.logout();
      return of(false);
    }

    return this.http
      .get<CheckTokenResponse>(`${baseUrl}/auth/check-token`)
      .pipe(
        map(response => this.handleCheckTokenSuccess(response)),
        catchError(error => this.handleAuthError(error)),
      );
  }

  // Cerrar sesión
  logout(): void {
    this._user.set(null);
    this._token.set(null);
    this._authStatus.set('not-authenticated');

    localStorage.removeItem('token');
  }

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
  private handleAuthError(error: unknown): Observable<boolean> {
    this.logout();
    return of(false);
  }
}