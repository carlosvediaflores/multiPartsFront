import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';

import { ActivatedRoute } from '@angular/router';

import {
  rxResource,
  toSignal,
} from '@angular/core/rxjs-interop';

import {
  firstValueFrom,
  map,
  of,
} from 'rxjs';

import Swal from 'sweetalert2';

import { PermisosService } from '../../services/permisos.service';
import { RolesService } from '../../services/roles.service';

import { Permiso } from '../../interfaces/permisos.interface';
import { Role } from '../../interfaces/roles.interface';

@Component({
  selector: 'app-rol-detail',
  imports: [],
  templateUrl: './rol-detail.html',
  styleUrl: './rol-detail.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RolDetail {

  private activatedRoute = inject(ActivatedRoute);
  private permisosService = inject(PermisosService);
  private rolesService = inject(RolesService);

  // ==========================================
  // IDENTIFICADOR DEL ROL
  // ==========================================

  rolId = toSignal(
    this.activatedRoute.paramMap.pipe(
      map(params => params.get('id') ?? '')
    ),
    {
      initialValue: '',
    }
  );

  // ==========================================
  // ESTADOS
  // ==========================================

  isUpdating = signal(false);

  // ==========================================
  // RECURSO DEL ROL
  // ==========================================

  rolResource = rxResource({
    params: () => this.rolId(),

    stream: ({ params: id }) => {
      if (!id) {
        return of(null);
      }

      return this.rolesService.getRoleById(id);
    },
  });

  // ==========================================
  // RECURSO DE PERMISOS AGRUPADOS
  // ==========================================

  permisosGroupResource = rxResource({
    stream: () => this.permisosService.getGroups(),
  });

  // ==========================================
  // AGRUPAR PERMISOS
  // ==========================================

  groupedPermissions = computed<[string, Permiso[]][]>(() => {

    const groups = this.permisosGroupResource.value();

    if (!groups) return [];

    return Object.entries(groups) as [string, Permiso[]][];

  });

  // ==========================================
  // VERIFICAR PERMISO ASIGNADO
  // ==========================================

  hasPermission(permissionId: string): boolean {

    const role = this.rolResource.value();

    return (
      role?.permissions?.some(
        permission => permission._id === permissionId
      ) ?? false
    );

  }

  // ==========================================
  // CONTAR PERMISOS ASIGNADOS POR GRUPO
  // ==========================================

  countAssigned(permissions: Permiso[]): number {

    return permissions.filter(
      permission => this.hasPermission(permission._id)
    ).length;

  }

  // ==========================================
  // ASIGNAR / DESASIGNAR PERMISO
  // ==========================================

  async togglePermission(permiso: Permiso): Promise<void> {

    const role = this.rolResource.value();

    if (!role || this.isUpdating()) return;

    const exists = role.permissions.some(
      permission => permission._id === permiso._id
    );

    // Calculamos la nueva lista de permisos.
    const permissions = exists
      ? role.permissions.filter(
          permission => permission._id !== permiso._id
        )
      : [
          ...role.permissions,
          permiso,
        ];

    // El backend recibe solamente los IDs.
    const data = {
      permissions: permissions.map(
        permission => permission._id
      ),
    };

    this.isUpdating.set(true);

    try {

      await firstValueFrom(
        this.rolesService.updateRole(role._id, data)
      );

      // Recargar el rol con sus permisos poblados.
      this.rolResource.reload();

      await Swal.fire({
        icon: 'success',
        title: 'Correcto',
        text: exists
          ? 'Permiso desasignado correctamente.'
          : 'Permiso asignado correctamente.',
        timer: 1500,
        showConfirmButton: false,
      });

    } catch (error: any) {

      console.error(
        'Error al actualizar los permisos:',
        error
      );

      Swal.fire({
        icon: 'error',
        title: 'Error',
        text:
          error?.error?.message ||
          'No fue posible actualizar los permisos.',
        confirmButtonText: 'Aceptar',
      });

    } finally {

      this.isUpdating.set(false);

    }

  }

}