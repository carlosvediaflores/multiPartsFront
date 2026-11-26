export interface User {
  _id: string;
  email: string;
  nombre: string;
  apellidos: string;

  ci?: string;
  fechaNac?: Date;
  direccion?: string;
  telefono?: string;
  foto?: string;
  genero?: string;

  isActive: boolean;
  roles: Role[];

  fechaCreacion?: Date;
  fechaModificacion?: Date | null;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface Role {
  _id: string;
  name: string;
  description?: string;
  isActive: boolean;
  permissions: Permission[];
}

export interface Permission {
  _id: string;
  name: string;
  description?: string;
  urn: string;
  method: string;
  isActive: boolean;
}