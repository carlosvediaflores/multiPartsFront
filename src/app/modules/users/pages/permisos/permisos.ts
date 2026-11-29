
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';

import { HttpErrorResponse } from '@angular/common/http';

import {
  FormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';

import { ActivatedRoute, Router } from '@angular/router';

import {
  rxResource,
  toObservable,
  toSignal,
  takeUntilDestroyed,
} from '@angular/core/rxjs-interop';

import {
  combineLatest,
  debounceTime,
  distinctUntilChanged,
  firstValueFrom,
  map,
  switchMap,
} from 'rxjs';

import {
  Permiso,
} from '../../interfaces/permisos.interface';

import { PermisosService } from '../../services/permisos.service';
import { Pagination } from '../../../../shared/components/pagination/pagination';
import { FormErrorLabel } from '../../../../components/form-error-label/form-error-label';

@Component({
  selector: 'app-permisos',
  imports: [
    ReactiveFormsModule,
    Pagination,
    FormErrorLabel,
  ],
  templateUrl: './permisos.html',
  styleUrl: './permisos.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Permisos {

  private readonly permisosService = inject(PermisosService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);

  // ==========================================
  // ESTADO DE NOTIFICACIONES
  // ==========================================

  isPosting = signal(false);

  wasSaved = signal(false);
  successMessage = signal('');

  wasError = signal(false);
  errorMessage = signal('');

  // ==========================================
  // PAGINACIÓN
  // ==========================================

  permisosPerPage = signal(10);

  currentPage = toSignal(
    this.route.queryParamMap.pipe(
      map(params => Number(params.get('page')) || 1),
      map(page => Math.max(1, page)),
    ),
    {
      initialValue: 1,
    },
  );

  private readonly currentPage$ = toObservable(this.currentPage);
  private readonly permisosPerPage$ = toObservable(this.permisosPerPage);

  // ==========================================
  // BÚSQUEDA
  // ==========================================

  busquedaAvanzada = signal(false);

  filtrosAplicados = signal<Record<string, string>>({});

  private readonly filtrosAplicados$ = toObservable(this.filtrosAplicados);

  searchForm = this.fb.nonNullable.group({
    name: [''],
    description: [''],
    method: [''],
    urn: [''],
  });

  // ==========================================
  // RECURSO DE PERMISOS
  // ==========================================

  permisosResource = rxResource({
    stream: () =>
      combineLatest([
        this.currentPage$,
        this.permisosPerPage$,
        this.filtrosAplicados$,
      ]).pipe(
        switchMap(([page, limit, filtros]) =>
          this.permisosService.getPermisos({
            ...filtros,
            limit,
            offset: (page - 1) * limit,
          }),
        ),
      ),
  });

  // ==========================================
  // DATOS DERIVADOS
  // ==========================================

  totalPermisos = computed(
    () => this.permisosResource.value()?.total ?? 0,
  );

  totalPages = computed(
    () => this.permisosResource.value()?.pages ?? 1,
  );

  permisosActuales = computed(
    () => this.permisosResource.value()?.permissions ?? [],
  );

  // ==========================================
  // FORMULARIO CREAR / EDITAR
  // ==========================================

  selectedPermisoId = signal('new');

  permisoForm = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    description: [''],
    method: ['', Validators.required],
    urn: ['', Validators.required],
  });

  // ==========================================
  // CONSTRUCTOR
  // ==========================================

  constructor() {

    // Búsqueda automática por nombre.

    this.searchForm.controls.name.valueChanges
      .pipe(
        debounceTime(350),
        map(() => this.obtenerFiltrosBasicos()),
        distinctUntilChanged(
          (a, b) => JSON.stringify(a) === JSON.stringify(b),
        ),
        takeUntilDestroyed(),
      )
      .subscribe(filtros => {

        if (!this.busquedaAvanzada()) {
          this.aplicarFiltros(filtros);
        }

      });

  }

  // ==========================================
  // FILTROS
  // ==========================================

  private obtenerFiltrosBasicos(): Record<string, string> {

    const name = this.searchForm.controls.name.value.trim();

    const filtros: Record<string, string> = {};

    if (name) {
      filtros['name'] = name;
    }

    return filtros;

  }

  private obtenerTodosLosFiltros(): Record<string, string> {

    const valores = this.searchForm.getRawValue();

    const filtros: Record<string, string> = {};

    Object.entries(valores).forEach(([key, value]) => {

      const valor = value.trim();

      if (valor) {
        filtros[key] = valor;
      }

    });

    return filtros;

  }

  private aplicarFiltros(filtros: Record<string, string>): void {

    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        page: 1,
      },
      queryParamsHandling: 'merge',
    }).then(() => {

      this.filtrosAplicados.set(filtros);

    });

  }

  buscarPermisos(): void {

    this.aplicarFiltros(
      this.busquedaAvanzada()
        ? this.obtenerTodosLosFiltros()
        : this.obtenerFiltrosBasicos(),
    );

  }

  limpiarBusqueda(): void {

    this.searchForm.reset({
      name: '',
      description: '',
      method: '',
      urn: '',
    });

    this.busquedaAvanzada.set(false);

    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        page: 1,
      },
      queryParamsHandling: 'merge',
    }).then(() => {

      this.filtrosAplicados.set({});

    });

  }

  toggleBusquedaAvanzada(): void {

    this.busquedaAvanzada.update(value => !value);

    if (!this.busquedaAvanzada()) {
      this.aplicarFiltros(this.obtenerFiltrosBasicos());
    }

  }

  // ==========================================
  // PAGINACIÓN
  // ==========================================

  cambiarCantidadPorPagina(event: Event): void {

    const select = event.target as HTMLSelectElement;
    const limit = Number(select.value);

    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        page: 1,
      },
      queryParamsHandling: 'merge',
    }).then(() => {

      this.permisosPerPage.set(limit);

    });

  }

  // ==========================================
  // MODAL NUEVO
  // ==========================================

  openNewModal(): void {

    this.limpiarNotificaciones();

    this.selectedPermisoId.set('new');

    this.permisoForm.reset({
      name: '',
      description: '',
      method: '',
      urn: '',
    });

    const modal = document.getElementById(
      'permiso_modal',
    ) as HTMLDialogElement | null;

    modal?.showModal();

  }

  // ==========================================
  // MODAL EDITAR
  // ==========================================

  openEditModal(permiso: Permiso): void {

    this.limpiarNotificaciones();

    this.selectedPermisoId.set(permiso._id);

    this.permisoForm.reset({
      name: permiso.name,
      description: permiso.description ?? '',
      method: permiso.method,
      urn: permiso.urn,
    });

    const modal = document.getElementById(
      'permiso_modal',
    ) as HTMLDialogElement | null;

    modal?.showModal();

  }

  closeModal(): void {

    const modal = document.getElementById(
      'permiso_modal',
    ) as HTMLDialogElement | null;

    modal?.close();

  }

  // ==========================================
  // GUARDAR / ACTUALIZAR
  // ==========================================

  async onSubmit(): Promise<void> {

    if (this.permisoForm.invalid || this.isPosting()) {

      this.permisoForm.markAllAsTouched();

      return;

    }

    this.isPosting.set(true);
    this.limpiarNotificaciones();

    try {

      const permisoLike = this.permisoForm.getRawValue();

      const esNuevo = this.selectedPermisoId() === 'new';

      if (esNuevo) {

        await firstValueFrom(
          this.permisosService.createPermiso(permisoLike),
        );

      } else {

        await firstValueFrom(
          this.permisosService.updatePermiso(
            this.selectedPermisoId(),
            permisoLike,
          ),
        );

      }

      this.successMessage.set(
        esNuevo
          ? 'Permiso creado correctamente.'
          : 'Permiso actualizado correctamente.',
      );

      this.wasSaved.set(true);

      this.closeModal();

      this.permisoForm.reset({
        name: '',
        description: '',
        method: '',
        urn: '',
      });

      this.permisosResource.reload();

      setTimeout(() => {
        this.wasSaved.set(false);
      }, 4000);

    } catch (error: unknown) {

      console.error('Error al guardar permiso:', error);

      this.errorMessage.set(
        this.obtenerMensajeError(error),
      );

      this.wasError.set(true);

      // No cerrar el modal: el usuario puede corregir o revisar.

    } finally {

      this.isPosting.set(false);

    }

  }

  // ==========================================
  // OBTENER MENSAJE DEL BACKEND
  // ==========================================

  private obtenerMensajeError(error: unknown): string {

    if (error instanceof HttpErrorResponse) {

      const respuesta = error.error;

      // Cuando el backend devuelve texto directamente.
      if (typeof respuesta === 'string' && respuesta.trim()) {
        return respuesta;
      }

      // Respuesta estándar de NestJS.
      const mensaje = respuesta?.message;

      if (Array.isArray(mensaje)) {
        return mensaje.join('\n');
      }

      if (typeof mensaje === 'string' && mensaje.trim()) {
        return mensaje;
      }

      switch (error.status) {

        case 0:
          return 'No se pudo conectar con el servidor. Verifica tu conexión.';

        case 400:
          return 'Los datos enviados no son válidos.';

        case 401:
          return 'Tu sesión ha expirado. Inicia sesión nuevamente.';

        case 403:
          return 'No tienes los permisos necesarios para realizar esta operación. Contáctate con el administrador del sistema.';

        case 404:
          return 'No se encontró el registro solicitado.';

        case 409:
          return 'El registro ya existe o genera un conflicto.';

        case 500:
          return 'Ocurrió un error interno en el servidor.';

        default:
          return `Error HTTP ${error.status}: No se pudo procesar la solicitud.`;

      }

    }

    if (error instanceof Error && error.message) {
      return error.message;
    }

    return 'No se pudo completar la operación. Intenta nuevamente.';

  }

  // ==========================================
  // NOTIFICACIONES
  // ==========================================

  private limpiarNotificaciones(): void {

    this.wasSaved.set(false);
    this.wasError.set(false);

    this.successMessage.set('');
    this.errorMessage.set('');

  }

  cerrarError(): void {

    this.wasError.set(false);
    this.errorMessage.set('');

  }

  // ==========================================
  // VALIDACIONES
  // ==========================================

  getFieldError(fieldName: string): string | null {

    const control = this.permisoForm.get(fieldName);

    if (!control || !control.touched) {
      return null;
    }

    if (control.hasError('required')) {
      return 'Campo requerido.';
    }

    if (control.hasError('minlength')) {
      return 'Debe contener al menos 2 caracteres.';
    }

    return null;

  }

}
