
export interface Product {
  _id: string;

  nombre: string;
  descripcion?: string;

  stock: number;
  precio: number;
  costo: number;
  cantidadAlerta: number;

  slug?: string;
  codigo?: string;
  ubicacion?: string;

  unidadMedida?: UnidadMedida | null;
  marca?: Marca | null;
  category?: Category | null;

  isActive: boolean;

  images: ProductImage[];

  productosCompras?: string[];
  productosVentas?: string[];

  idUsuarioCreacion?: string;
  idUsuarioModificacion?: string;

  fechaCreacion?: Date | string;
  fechaModificacion?: Date | string | null;

  __v?: number;
}

export interface UnidadMedida {
  _id: string;
  name: string;
  simbolo?: string;
}

export interface Marca {
  _id: string;
  name: string;
  description?: string;
}

export interface Category {
  _id: string;
  name: string;
  description?: string;
}

export interface ProductImage {
  _id: string;
  url: string;
  productId: string;
}
