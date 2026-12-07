
import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, of } from 'rxjs';

import {
  Marca,
  MarcasResponse,
  CreateMarca,
  UpdateMarca,
} from '../interfaces/marcas.interface';

import { environment } from '../../../../environments/environment.development';

const baseUrl = environment.apiUrl;

interface Options {
  limit?: number;
  offset?: number;
  termino?: string;
  name?: string;
  description?: string;
  isActive?: boolean;
}

const emptyMarca: Marca = {
  _id: 'new',
  name: '',
  description: '',
  isActive: true,
};

@Injectable({
  providedIn: 'root',
})
export class MarcasService {

  private http = inject(HttpClient);

  getMarcas(options: Options): Observable<MarcasResponse> {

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

    return this.http.get<MarcasResponse>(
      `${baseUrl}/marcas`,
      { params }
    );
  }

  getMarcaById(id: string): Observable<Marca> {

    if (id === 'new') {
      return of(emptyMarca);
    }

    return this.http.get<Marca>(
      `${baseUrl}/marcas/${id}`
    );
  }

  createMarca(marca: CreateMarca) {

    return this.http.post<Marca>(
      `${baseUrl}/marcas`,
      marca
    );
  }

  updateMarca(
    id: string,
    marca: UpdateMarca
  ) {

    return this.http.patch<Marca>(
      `${baseUrl}/marcas/${id}`,
      marca
    );
  }

}
