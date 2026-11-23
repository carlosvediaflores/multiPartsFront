import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { of } from 'rxjs';



import {
  CreateRole,
  Role,
  UpdateRole,
} from '../interfaces/roles.interface';
import { environment } from '../../../../environments/environment.development';

const baseUrl = environment.apiUrl;

const emptyRole: Role = {
  _id: 'new',
  name: '',
  description: '',
  permissions: [],
};

@Injectable({
  providedIn: 'root',
})
export class RolesService {

  private http = inject(HttpClient);

  // ==========================================
  // LISTAR ROLES
  // ==========================================

  getRoles() {
    return this.http.get<Role[]>(`${baseUrl}/roles`);
  }

  // ==========================================
  // OBTENER ROL POR ID
  // ==========================================

  getRoleById(id: string) {
    if (id === 'new') {
      return of(emptyRole);
    }

    return this.http.get<Role>(`${baseUrl}/roles/${id}`);
  }

  // ==========================================
  // CREAR ROL
  // ==========================================

  createRole(data: CreateRole) {
    return this.http.post<Role>(
      `${baseUrl}/roles`,
      data
    );
  }

  // ==========================================
  // ACTUALIZAR ROL
  // ==========================================

  updateRole(id: string, data: UpdateRole) {
    return this.http.patch<Role>(
      `${baseUrl}/roles/${id}`,
      data
    );
  }

  // ==========================================
  // ELIMINAR ROL
  // ==========================================

  deleteRole(id: string) {
    return this.http.delete<{ message: string }>(
      `${baseUrl}/roles/${id}`
    );
  }

}