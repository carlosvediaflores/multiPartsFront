
import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, of } from 'rxjs';

import {
  Categoria,
  CategoriasResponse,
  CreateCategoria,
  UpdateCategoria,
} from '../interfaces/categorias.interface';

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

const emptyCategoria: Categoria = {
  _id: 'new',
  name: '',
  description: '',
  isActive: true,
};

@Injectable({
  providedIn: 'root',
})
export class CategoriasService {

  private http = inject(HttpClient);

  getCategorias(options: Options): Observable<CategoriasResponse> {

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

    return this.http.get<CategoriasResponse>(
      `${baseUrl}/categories`,
      { params }
    );
  }

  getCategoriaById(id: string): Observable<Categoria> {

    if (id === 'new') {
      return of(emptyCategoria);
    }

    return this.http.get<Categoria>(
      `${baseUrl}/categories/${id}`
    );
  }

  createCategoria(categoria: CreateCategoria) {

    return this.http.post<Categoria>(
      `${baseUrl}/categories`,
      categoria
    );
  }

  updateCategoria(
    id: string,
    categoria: UpdateCategoria
  ) {

    return this.http.patch<Categoria>(
      `${baseUrl}/categories/${id}`,
      categoria
    );
  }

}
