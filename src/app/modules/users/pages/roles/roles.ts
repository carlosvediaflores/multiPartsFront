import {
  ChangeDetectionStrategy,
  Component,
  inject,
  signal,
} from '@angular/core';

import {
  FormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';

import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { rxResource } from '@angular/core/rxjs-interop';
import Swal from 'sweetalert2';

import { RolesService } from '../../services/roles.service';
import {
  CreateRole,
  Role,
} from '../../interfaces/roles.interface';

@Component({
  selector: 'app-roles',
  imports: [
    ReactiveFormsModule,
    RouterLink,
  ],
  templateUrl: './roles.html',
  styleUrl: './roles.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Roles {

  private rolesService = inject(RolesService);
  private fb = inject(FormBuilder);

  // ==========================================
  // ESTADOS
  // ==========================================

  rolesResource = rxResource({
    stream: () => this.rolesService.getRoles(),
  });

  selectedRoleId = signal<string>('new');

  isPosting = signal<boolean>(false);

  // ==========================================
  // FORMULARIO
  // ==========================================

  roleForm = this.fb.nonNullable.group({
    name: ['', Validators.required],
    description: ['', Validators.required],
    permissions: this.fb.nonNullable.control<string[]>([]),
  });

  // ==========================================
  // MODAL
  // ==========================================

  private get roleModal(): HTMLDialogElement | null {
    return document.getElementById(
      'role_modal'
    ) as HTMLDialogElement | null;
  }

  openNewModal(): void {

    this.selectedRoleId.set('new');

    this.roleForm.reset({
      name: '',
      description: '',
      permissions: [],
    });

    this.roleForm.markAsPristine();
    this.roleForm.markAsUntouched();

    this.roleModal?.showModal();
  }

  openEditModal(role: Role): void {

    this.selectedRoleId.set(role._id);

    this.roleForm.reset({
      name: role.name,
      description: role.description,

      // Convertimos Permiso[] a string[]
      permissions: role.permissions.map(
        permission => permission._id
      ),
    });

    this.roleForm.markAsPristine();
    this.roleForm.markAsUntouched();

    this.roleModal?.showModal();
  }

  closeModal(): void {
    this.roleModal?.close();
  }

  // ==========================================
  // GUARDAR ROL
  // ==========================================

  async onSubmit(): Promise<void> {

    if (this.roleForm.invalid) {
      this.roleForm.markAllAsTouched();
      return;
    }

    if (this.isPosting()) return;

    this.isPosting.set(true);

    try {

      const data: CreateRole = this.roleForm.getRawValue();

      const roleId = this.selectedRoleId();

      if (roleId === 'new') {

        await firstValueFrom(
          this.rolesService.createRole(data)
        );

        this.closeModal();
        this.rolesResource.reload();

        await this.showSuccess(
          'El rol fue registrado correctamente.'
        );

      } else {

        await firstValueFrom(
          this.rolesService.updateRole(roleId, data)
        );

        this.closeModal();
        this.rolesResource.reload();

        await this.showSuccess(
          'El rol fue actualizado correctamente.'
        );
      }

    } catch (error: any) {

      console.error('Error al guardar el rol:', error);

      Swal.fire({
        icon: 'error',
        title: 'Error',
        text:
          error?.error?.message ||
          'No fue posible guardar el rol.',
        confirmButtonText: 'Aceptar',
      });

    } finally {

      this.isPosting.set(false);

    }
  }

  // ==========================================
  // ELIMINAR ROL
  // ==========================================

  async deleteRole(role: Role): Promise<void> {

    const result = await Swal.fire({
      icon: 'warning',
      title: '¿Eliminar rol?',
      html: `¿Estás seguro de eliminar el rol <strong>${role.name}</strong>?`,
      showCancelButton: true,
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#dc2626',
    });

    if (!result.isConfirmed) return;

    try {

      await firstValueFrom(
        this.rolesService.deleteRole(role._id)
      );

      this.rolesResource.reload();

      await this.showSuccess(
        'El rol fue eliminado correctamente.'
      );

    } catch (error: any) {

      console.error('Error al eliminar el rol:', error);

      Swal.fire({
        icon: 'error',
        title: 'Error',
        text:
          error?.error?.message ||
          'No fue posible eliminar el rol.',
        confirmButtonText: 'Aceptar',
      });

    }
  }

  // ==========================================
  // MENSAJES
  // ==========================================

  private showSuccess(message: string) {
    return Swal.fire({
      icon: 'success',
      title: 'Correcto',
      text: message,
      timer: 1800,
      showConfirmButton: false,
    });
  }

  // ==========================================
  // UTILIDADES
  // ==========================================

  get roles(): Role[] {
    return this.rolesResource.value() ?? [];
  }

  get isLoading(): boolean {
    return this.rolesResource.isLoading();
  }

  get hasError(): boolean {
    return this.rolesResource.error() !== undefined;
  }

}