import { inject, Injectable } from '@angular/core';

import { HttpClient } from '@angular/common/http';
import { Observable, of, tap } from 'rxjs';

import { UsersResponse } from '../interfaces/user.interface';
import { User } from '../../../auth/interfaces/user.interface';
import { environment } from '../../../../environments/environment.development';

const apiUrl = environment.apiUrl;

interface Options {
  limit?: number;
  offset?: number;
}

const emptyUser: User = {
  _id: 'new',
  nombre: '',
  apellidos: '',
  ci: '',
  fechaNac: new Date(),
  direccion: '',
  telefono: '',
  email: '',
  password: '',
  foto: '',
  genero:'',
  isActive: true,
  roles: [],
};
@Injectable({
  providedIn: 'root',
})
export class UserService {
   private http = inject(HttpClient);

    private usersCache = new Map<string, UsersResponse>();
  private userCache = new Map<string, User>();

   getUsers(options: Options): Observable<UsersResponse> {
    const { limit = 9, offset = 0 } = options;

    const key = `${limit}-${offset}`; // 9-0-''
    if (this.usersCache.has(key)) {
      return of(this.usersCache.get(key)!);
    }

    return this.http
      .get<UsersResponse>(`${apiUrl}/users`, {
        params: {
          limit,
          offset,
        },
      })
      .pipe(
        tap((resp) => console.log('respUsers', resp)),
        tap((resp) => this.usersCache.set(key, resp))
      );
  }

   getUserById(id: string): Observable<User> {
    if (id === 'new') {
      return of(emptyUser);
    }

    if (this.userCache.has(id)) {
      return of(this.userCache.get(id)!);
    }

    return this.http
      .get<User>(`${apiUrl}/users/${id}`)
      .pipe(tap((user) => this.userCache.set(id, user)));
  }

   createUser(
    userLike: Partial<User>
  ): Observable<User> {
    return this.http
      .post<User>(`${apiUrl}/users`, userLike)
      .pipe(
        tap(user => {
          this.userCache.set(user._id, user);
          this.usersCache.clear();
        })
      );
  }

  updateUser(
    id: string,
    userLike: Partial<User>
  ): Observable<User> {
    return this.http
      .patch<User>(`${apiUrl}/users/${id}`, userLike)
      .pipe(tap((user) => this.updateUserCache(user)));
  }

    private updateUserCache(user: User) {

    const userId = user._id;

    this.userCache.set(userId, user);

    this.usersCache.forEach((response) => {

      const exists = response.users.some(
        u => u._id === userId
      );

      if (exists) {

        response.users = response.users.map(
          u => u._id === userId ? user : u
        );

      } else {

        response.users.unshift(user);
        response.count += 1;

      }

    });

  }
}
