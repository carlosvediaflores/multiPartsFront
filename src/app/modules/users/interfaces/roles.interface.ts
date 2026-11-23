import { Permiso } from './permisos.interface';

// Respuesta del backend con permisos poblados
export interface Role {
  _id: string;
  name: string;
  description: string;
  permissions: Permiso[];
}

// Datos enviados al backend
export interface CreateRole {
  name: string;
  description: string;
  permissions: string[];
}

// Datos para actualizar un rol
export type UpdateRole = Partial<CreateRole>;