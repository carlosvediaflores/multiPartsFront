
export interface CategoriasResponse {
  total: number;
  pages: number;
  activeCount: number;
  inactiveCount: number;
  data: Categoria[];
}

// Datos de una categoría
export interface Categoria {
  _id: string;
  name: string;
  description?: string;
  isActive: boolean;

  fechaCreacion?: Date;
  fechaModificacion?: Date | null;
}

// Datos enviados al backend para registrar
export interface CreateCategoria {
  name: string;
  description?: string;
}

// Datos para actualizar una categoría
export type UpdateCategoria = Partial<CreateCategoria> & {
  isActive?: boolean;
};

// Parámetros de búsqueda y paginación
export interface FindAllCategorias {
  limit: number;
  offset: number;
  termino?: string;
  name?: string;
  description?: string;
  isActive?: boolean;
}
