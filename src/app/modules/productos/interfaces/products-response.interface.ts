
import { Product } from './product.interface';

export interface ProductsResponse {
  data: Product[];

  // Se conserva porque el backend también devuelve esta propiedad.
  products?: Product[];

  total: number;
  activeCount: number;
  inactiveCount: number;

  limit: number;
  offset: number;
  pages: number;
}
