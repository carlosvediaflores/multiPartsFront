
export interface Unidad {
  _id: string;
  name: string;
  simbolo?: string;
  description?: string;
  isActive: boolean;
  fechaCreacion?: string;
  fechaModificacion?: string | null;
}

export interface FindAllUnidad {
  limit?: number;
  offset?: number;
  name?: string;
  simbolo?: string;
  description?: string;
  isActive?: boolean;
  termino?: string;
}

export interface FindAllUnidadResponse {
  data: Unidad[];
  total: number;
  activeCount: number;
  inactiveCount: number;
  pages: number;
}

export interface CreateUnidad {
  name: string;
  simbolo?: string;
  description?: string;
}

export interface UpdateUnidad {
  name?: string;
  simbolo?: string;
  description?: string;
  isActive?: boolean;
}
