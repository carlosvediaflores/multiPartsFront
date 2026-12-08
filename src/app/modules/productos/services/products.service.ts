
import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../../environments/environment.development';

import { Product } from '../interfaces/product.interface';
import { ProductsResponse } from '../interfaces/products-response.interface';

const apiUrl = environment.apiUrl;

export interface ProductFilters {
  limit?: number;
  offset?: number;

  termino?: string;

  nombre?: string;
  descripcion?: string;
  codigo?: string;
  slug?: string;
  ubicacion?: string;

  // Stock
  deCantidad?: number;
  ACantidad?: number;

  // Costo de compra
  dePrecioCompra?: number;
  APrecioCompra?: number;

  // Precio de venta
  dePrecioVenta?: number;
  APrecioVenta?: number;

  // Cantidad de alerta
  deCantidadAlert?: number;
  aCantidadAlert?: number;

  unidadMedida?: string;
  marca?: string;
  category?: string;

  isActive?: boolean;
}

@Injectable({
  providedIn: 'root',
})
export class ProductsService {

  private readonly http = inject(HttpClient);

  // ======================================
  // LISTAR PRODUCTOS
  // ======================================

  getProducts(options: ProductFilters = {}): Observable<ProductsResponse> {

    const params = Object.fromEntries(
      Object.entries(options).filter(
        ([, value]) =>
          value !== undefined &&
          value !== null &&
          value !== '',
      ),
    );

    return this.http.get<ProductsResponse>(
      `${apiUrl}/products`,
      { params },
    );

  }

  // ======================================
  // OBTENER PRODUCTO POR ID
  // ======================================

  getProductById(id: string): Observable<Product> {

    return this.http.get<Product>(
      `${apiUrl}/products/${id}`,
    );

  }

  // ======================================
  // CREAR PRODUCTO
  // ======================================

  createProduct(data: FormData): Observable<Product> {
  return this.http.post<Product>(`${apiUrl}/products`, data);
}

  // ======================================
  // ACTUALIZAR PRODUCTO
  // ======================================

 updateProduct(id: string, data: FormData): Observable<Product> {
  return this.http.patch<Product>(`${apiUrl}/products/${id}`, data);
}

  // ======================================
  // ELIMINAR IMAGEN DE PRODUCTO
  // ======================================

 removeProductImage(imageId: string): Observable<void> {
  return this.http.delete<void>(`${apiUrl}/products/image/${imageId}`);
}

// ======================================
// URL DE IMAGEN DEL PRODUCTO
// ======================================

getProductImageUrl(imageName: string): string {
  return `${apiUrl}/products/getImageProduct/${encodeURIComponent(imageName)}`;
}


}
