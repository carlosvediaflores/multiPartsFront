
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
  OnDestroy,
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
  Unidad,
  FindAllUnidad,
} from '../../interfaces/unidad.interface';

import { UnidadService } from '../../services/unidad.service';

import { Pagination } from '../../../../shared/components/pagination/pagination';

import { FormErrorLabel } from '../../../../components/form-error-label/form-error-label';

@Component({
  selector: 'app-unidad-medida',
  imports: [
    ReactiveFormsModule,
    Pagination,
    FormErrorLabel,
  ],
  templateUrl: './unidad-medida.html',
  styleUrl: './unidad-medida.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UnidadMedida implements OnDestroy {

  private readonly unidadService = inject(UnidadService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);

  private notificacionTimer?: ReturnType<typeof setTimeout>;

  // ==========================================
  // NOTIFICACIONES
  // ==========================================

  isPosting = signal(false);

  wasSaved = signal(false);
  successMessage = signal('');

  wasError = signal(false);
  errorMessage = signal('');

  // ==========================================
  // PAGINACIÓN
  // ==========================================

  unidadesPerPage = signal(10);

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

  private readonly unidadesPerPage$ = toObservable(
    this.unidadesPerPage,
  );

  // ==========================================
  // BÚSQUEDA
  // ==========================================

  busquedaAvanzada = signal(false);

  filtrosAplicados = signal<Partial<FindAllUnidad>>({});

  private readonly filtrosAplicados$ = toObservable(
    this.filtrosAplicados,
  );

  searchForm = this.fb.nonNullable.group({
    termino: [''],
    name: [''],
    simbolo: [''],
    description: [''],
    isActive: [''],
  });

  // ==========================================
  // RECURSO DE UNIDADES
  // ==========================================

  unidadesResource = rxResource({

    stream: () =>
      combineLatest([
        this.currentPage$,
        this.unidadesPerPage$,
        this.filtrosAplicados$,
      ]).pipe(

        switchMap(([page, limit, filtros]) =>
          this.unidadService.getUnidades({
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

  totalUnidades = computed(
    () => this.unidadesResource.value()?.total ?? 0,
  );

  totalPages = computed(
    () => this.unidadesResource.value()?.pages ?? 1,
  );

  totalActivas = computed(
    () => this.unidadesResource.value()?.activeCount ?? 0,
  );

  totalInactivas = computed(
    () => this.unidadesResource.value()?.inactiveCount ?? 0,
  );

  unidadesActuales = computed(
    () => this.unidadesResource.value()?.data ?? [],
  );

  // ==========================================
  // FORMULARIO CREAR / EDITAR
  // ==========================================

  selectedUnidadId = signal('new');

  unidadForm = this.fb.nonNullable.group({

    name: [
      '',
      [
        Validators.required,
        Validators.minLength(2),
        Validators.maxLength(50),
      ],
    ],

    simbolo: [
      '',
      [
        Validators.maxLength(10),
      ],
    ],

    description: [
      '',
      [
        Validators.maxLength(250),
      ],
    ],

    isActive: [true],

  });

  // ==========================================
  // CONSTRUCTOR
  // ==========================================

  constructor() {

    // BÚSQUEDA AUTOMÁTICA POR TÉRMINO

    this.searchForm.controls.termino.valueChanges
      .pipe(
        debounceTime(350),

        map(() => this.obtenerFiltrosAutomaticos()),

        distinctUntilChanged(
          (a, b) => JSON.stringify(a) === JSON.stringify(b),
        ),

        takeUntilDestroyed(),
      )
      .subscribe(filtros => {
        this.aplicarFiltros(filtros);
      });

    // BÚSQUEDA AUTOMÁTICA POR ESTADO

    this.searchForm.controls.isActive.valueChanges
      .pipe(
        map(() => this.obtenerFiltrosAutomaticos()),

        distinctUntilChanged(
          (a, b) => JSON.stringify(a) === JSON.stringify(b),
        ),

        takeUntilDestroyed(),
      )
      .subscribe(filtros => {
        this.aplicarFiltros(filtros);
      });

  }

  // ==========================================
  // FILTROS AVANZADOS
  // ==========================================

  toggleBusquedaAvanzada(): void {
    this.busquedaAvanzada.update(value => !value);
  }

  // ==========================================
  // OBTENER FILTROS AUTOMÁTICOS
  // ==========================================

  private obtenerFiltrosAutomaticos(): Partial<FindAllUnidad> {

    const termino = this.searchForm.controls.termino.value.trim();

    const estado = this.searchForm.controls.isActive.value;

    const filtros: Partial<FindAllUnidad> = {

      name: this.filtrosAplicados().name,

      simbolo: this.filtrosAplicados().simbolo,

      description: this.filtrosAplicados().description,

    };

    if (termino) {
      filtros.termino = termino;
    }

    if (estado !== '') {
      filtros.isActive = estado === 'true';
    }

    return filtros;
  }

  // ==========================================
  // OBTENER TODOS LOS FILTROS
  // ==========================================

  private obtenerTodosLosFiltros(): Partial<FindAllUnidad> {

    const valores = this.searchForm.getRawValue();

    const filtros: Partial<FindAllUnidad> = {};

    const termino = valores.termino.trim();

    const name = valores.name.trim();

    const simbolo = valores.simbolo.trim();

    const description = valores.description.trim();

    if (termino) {
      filtros.termino = termino;
    }

    if (name) {
      filtros.name = name;
    }

    if (simbolo) {
      filtros.simbolo = simbolo;
    }

    if (description) {
      filtros.description = description;
    }

    if (valores.isActive !== '') {
      filtros.isActive = valores.isActive === 'true';
    }

    return filtros;
  }

  // ==========================================
  // APLICAR FILTROS
  // ==========================================

  private aplicarFiltros(filtros: Partial<FindAllUnidad>): void {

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

  // ==========================================
  // BUSCAR UNIDADES
  // ==========================================

  buscarUnidades(): void {
    this.aplicarFiltros(this.obtenerTodosLosFiltros());
  }

  // ==========================================
  // LIMPIAR BÚSQUEDA
  // ==========================================

  limpiarBusqueda(): void {

    this.searchForm.reset({

      termino: '',
      name: '',
      simbolo: '',
      description: '',
      isActive: '',

    });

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

  // ==========================================
  // PAGINACIÓN
  // ==========================================

  cambiarCantidadPorPagina(event: Event): void {

    const select = event.target as HTMLSelectElement;

    const limit = Number(select.value);

    if (![10, 20, 50, 100].includes(limit)) {
      return;
    }

    this.router.navigate([], {

      relativeTo: this.route,

      queryParams: {
        page: 1,
      },

      queryParamsHandling: 'merge',

    }).then(() => {

      this.unidadesPerPage.set(limit);

    });

  }

  // ==========================================
  // MODAL NUEVA UNIDAD
  // ==========================================

  openNewModal(): void {

    this.limpiarNotificaciones();

    this.selectedUnidadId.set('new');

    this.unidadForm.reset({

      name: '',
      simbolo: '',
      description: '',
      isActive: true,

    });

    this.unidadForm.markAsPristine();

    this.unidadForm.markAsUntouched();

    const modal = document.getElementById(
      'unidad_modal',
    ) as HTMLDialogElement | null;

    modal?.showModal();

  }

  // ==========================================
  // MODAL EDITAR UNIDAD
  // ==========================================

  openEditModal(unidad: Unidad): void {

    this.limpiarNotificaciones();

    this.selectedUnidadId.set(unidad._id);

    this.unidadForm.reset({

      name: unidad.name,

      simbolo: unidad.simbolo ?? '',

      description: unidad.description ?? '',

      isActive: unidad.isActive,

    });

    this.unidadForm.markAsPristine();

    this.unidadForm.markAsUntouched();

    const modal = document.getElementById(
      'unidad_modal',
    ) as HTMLDialogElement | null;

    modal?.showModal();

  }

  // ==========================================
  // CERRAR MODAL
  // ==========================================

  closeModal(): void {

    const modal = document.getElementById(
      'unidad_modal',
    ) as HTMLDialogElement | null;

    modal?.close();

  }

  // ==========================================
  // GUARDAR / ACTUALIZAR UNIDAD
  // ==========================================

  async onSubmit(): Promise<void> {

    if (this.unidadForm.invalid || this.isPosting()) {

      this.unidadForm.markAllAsTouched();

      return;

    }

    this.isPosting.set(true);

    this.limpiarNotificaciones();

    try {

      const unidadLike = this.unidadForm.getRawValue();

      const esNuevo = this.selectedUnidadId() === 'new';

      // CREAR UNIDAD

      if (esNuevo) {

        await firstValueFrom(

          this.unidadService.createUnidad({

            name: unidadLike.name.trim(),

            simbolo: unidadLike.simbolo.trim(),

            description: unidadLike.description.trim(),

          }),

        );

      } else {

        // ACTUALIZAR UNIDAD

        await firstValueFrom(

          this.unidadService.updateUnidad(

            this.selectedUnidadId(),

            {

              name: unidadLike.name.trim(),

              simbolo: unidadLike.simbolo.trim(),

              description: unidadLike.description.trim(),

              isActive: unidadLike.isActive,

            },

          ),

        );

      }

      // NOTIFICACIÓN DE ÉXITO

      this.successMessage.set(

        esNuevo

          ? 'Unidad de medida creada correctamente.'

          : 'Unidad de medida actualizada correctamente.',

      );

      this.wasSaved.set(true);

      this.closeModal();

      // LIMPIAR FORMULARIO

      this.unidadForm.reset({

        name: '',
        simbolo: '',
        description: '',
        isActive: true,

      });

      // RECARGAR UNIDADES

      this.unidadesResource.reload();

      // TEMPORIZADOR

      this.limpiarTemporizador();

      this.notificacionTimer = setTimeout(() => {

        this.wasSaved.set(false);

      }, 4000);

    } catch (error: unknown) {

      console.error('Error al guardar unidad:', error);

      this.errorMessage.set(
        this.obtenerMensajeError(error),
      );

      this.wasError.set(true);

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

      if (typeof respuesta === 'string' && respuesta.trim()) {
        return respuesta;
      }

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
          return 'No tienes los permisos necesarios para realizar esta operación.';

        case 404:
          return 'No se encontró la unidad de medida solicitada.';

        case 409:
          return 'Ya existe una unidad de medida registrada con ese nombre.';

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
  // LIMPIAR NOTIFICACIONES
  // ==========================================

  private limpiarNotificaciones(): void {

    this.wasSaved.set(false);

    this.wasError.set(false);

    this.successMessage.set('');

    this.errorMessage.set('');

    this.limpiarTemporizador();

  }

  // ==========================================
  // CERRAR NOTIFICACIÓN DE ERROR
  // ==========================================

  cerrarError(): void {

    this.wasError.set(false);

    this.errorMessage.set('');

  }

  // ==========================================
  // LIMPIAR TEMPORIZADOR
  // ==========================================

  private limpiarTemporizador(): void {

    if (this.notificacionTimer) {

      clearTimeout(this.notificacionTimer);

      this.notificacionTimer = undefined;

    }

  }

  // ==========================================
  // VALIDACIONES
  // ==========================================

  getFieldError(fieldName: string): string | null {

    const control = this.unidadForm.get(fieldName);

    if (!control || !control.touched) {
      return null;
    }

    if (control.hasError('required')) {
      return 'Campo requerido.';
    }

    if (control.hasError('minlength')) {
      return 'Debe contener al menos 2 caracteres.';
    }

    if (control.hasError('maxlength')) {

      const maximos: Record<string, string> = {
        name: 'No puede superar los 50 caracteres.',
        simbolo: 'No puede superar los 10 caracteres.',
        description: 'No puede superar los 250 caracteres.',
      };

      return maximos[fieldName] ?? 'Se superó la longitud máxima permitida.';

    }

    return null;
  }

  // ==========================================
  // DESTRUCCIÓN DEL COMPONENTE
  // ==========================================

  ngOnDestroy(): void {
    this.limpiarTemporizador();
  }

}
