
export interface Marca {
  _id: string;
  name: string;
  description?: string;
  isActive: boolean;

  fechaCreacion?: Date;
  fechaModificacion?: Date | null;
}

// Datos de respuesta del listado
export interface MarcasResponse {
  total: number;
  pages: number;
  activeCount: number;
  inactiveCount: number;
  data: Marca[];
}

// Datos enviados al backend para registrar
export interface CreateMarca {
  name: string;
  description?: string;
}

// Datos para actualizar una marca
export type UpdateMarca = Partial<CreateMarca> & {
  isActive?: boolean;
};

// Parámetros de búsqueda y paginación
export interface FindAllMarcas {
  limit: number;
  offset: number;
  termino?: string;
  name?: string;
  description?: string;
  isActive?: boolean;
}
