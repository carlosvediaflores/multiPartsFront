
import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, of } from 'rxjs';

import {
  Permiso,
  PermisosResponse,
} from '../interfaces/permisos.interface';

import { environment } from '../../../../environments/environment.development';

const baseUrl = environment.apiUrl;

interface Options {
  limit?: number;
  offset?: number;
  name?: string;
  description?: string;
  method?: string;
  urn?: string;
}

const emptyPermiso: Permiso = {
  _id: 'new',
  name: '',
  description: '',
  method: '',
  urn: '',
};

@Injectable({
  providedIn: 'root',
})
export class PermisosService {

  private http = inject(HttpClient);

  getPermisos(options: Options): Observable<PermisosResponse> {

    let params = new HttpParams();

    Object.entries(options).forEach(([key, value]) => {

      if (
        value !== undefined &&
        value !== null &&
        value !== ''
      ) {
        params = params.set(key, String(value));
      }

    });

    return this.http.get<PermisosResponse>(
      `${baseUrl}/permisos`,
      { params }
    );
  }

  getPermisoById(id: string): Observable<Permiso> {

    if (id === 'new') {
      return of(emptyPermiso);
    }

    return this.http.get<Permiso>(
      `${baseUrl}/permisos/${id}`
    );
  }

  createPermiso(permiso: Partial<Permiso>) {

    return this.http.post<Permiso>(
      `${baseUrl}/permisos`,
      permiso
    );
  }

  updatePermiso(
    id: string,
    permiso: Partial<Permiso>
  ) {

    return this.http.patch<Permiso>(
      `${baseUrl}/permisos/${id}`,
      permiso
    );
  }

  getGroups() {

    return this.http.get<Record<string, Permiso[]>>(
      `${baseUrl}/permisos/group/all`
    );
  }
}
