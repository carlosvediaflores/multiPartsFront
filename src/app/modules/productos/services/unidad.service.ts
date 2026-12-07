
import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, of } from 'rxjs';

import {
  Unidad,
  FindAllUnidad,
  FindAllUnidadResponse,
  CreateUnidad,
  UpdateUnidad,
} from '../interfaces/unidad.interface';

import { environment } from '../../../../environments/environment.development';

const baseUrl = environment.apiUrl;

const emptyUnidad: Unidad = {
  _id: 'new',
  name: '',
  simbolo: '',
  description: '',
  isActive: true,
};

@Injectable({
  providedIn: 'root',
})
export class UnidadService {

  private http = inject(HttpClient);

  // LISTAR UNIDADES
  getUnidades(options: FindAllUnidad): Observable<FindAllUnidadResponse> {

    let params = new HttpParams();

    Object.entries(options).forEach(([key, value]) => {

      if (value !== undefined && value !== null && value !== '') {
        params = params.set(key, String(value));
      }

    });

    return this.http.get<FindAllUnidadResponse>(
      `${baseUrl}/unidad`,
      { params },
    );
  }

  // CONSULTAR UNIDAD POR ID
  getUnidadById(id: string): Observable<Unidad> {

    if (id === 'new') {
      return of(emptyUnidad);
    }

    return this.http.get<Unidad>(
      `${baseUrl}/unidad/${id}`,
    );
  }

  // CREAR UNIDAD
  createUnidad(unidad: CreateUnidad): Observable<Unidad> {

    return this.http.post<Unidad>(
      `${baseUrl}/unidad`,
      unidad,
    );
  }

  // ACTUALIZAR UNIDAD
  updateUnidad(
    id: string,
    unidad: UpdateUnidad,
  ): Observable<Unidad> {

    return this.http.patch<Unidad>(
      `${baseUrl}/unidad/${id}`,
      unidad,
    );
  }
}
