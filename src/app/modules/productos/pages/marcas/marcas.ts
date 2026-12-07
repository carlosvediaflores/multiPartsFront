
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
  Marca,
  FindAllMarcas,
} from '../../interfaces/marcas.interface';

import { MarcasService } from '../../services/marcas.service';

import { Pagination } from '../../../../shared/components/pagination/pagination';

import { FormErrorLabel } from '../../../../components/form-error-label/form-error-label';


@Component({
  selector: 'app-marcas',
  imports: [
    ReactiveFormsModule,
    Pagination,
    FormErrorLabel,
  ],
  templateUrl: './marcas.html',
  styleUrl: './marcas.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Marcas implements OnDestroy {

  private readonly marcasService = inject(MarcasService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);

  private notificacionTimer?: ReturnType<typeof setTimeout>;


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

  marcasPerPage = signal(10);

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

  private readonly marcasPerPage$ = toObservable(
    this.marcasPerPage,
  );


  // ==========================================
  // BÚSQUEDA
  // ==========================================

  busquedaAvanzada = signal(false);

  filtrosAplicados = signal<Partial<FindAllMarcas>>({});

  private readonly filtrosAplicados$ = toObservable(
    this.filtrosAplicados,
  );

  searchForm = this.fb.nonNullable.group({

    termino: [''],

    name: [''],

    description: [''],

    isActive: [''],

  });


  // ==========================================
  // RECURSO DE MARCAS
  // ==========================================

  marcasResource = rxResource({

    stream: () =>

      combineLatest([

        this.currentPage$,

        this.marcasPerPage$,

        this.filtrosAplicados$,

      ]).pipe(

        switchMap(([page, limit, filtros]) =>

          this.marcasService.getMarcas({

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

  totalMarcas = computed(
    () => this.marcasResource.value()?.total ?? 0,
  );

  totalPages = computed(
    () => this.marcasResource.value()?.pages ?? 1,
  );

  totalActivas = computed(
    () => this.marcasResource.value()?.activeCount ?? 0,
  );

  totalInactivas = computed(
    () => this.marcasResource.value()?.inactiveCount ?? 0,
  );

  marcasActuales = computed(
    () => this.marcasResource.value()?.data ?? [],
  );


  // ==========================================
  // FORMULARIO CREAR / EDITAR
  // ==========================================

  selectedMarcaId = signal('new');

  marcaForm = this.fb.nonNullable.group({

    name: [
      '',
      [
        Validators.required,
        Validators.minLength(2),
        Validators.maxLength(80),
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

    // ----------------------------------------
    // BÚSQUEDA AUTOMÁTICA POR TÉRMINO
    // ----------------------------------------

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


    // ----------------------------------------
    // BÚSQUEDA AUTOMÁTICA POR ESTADO
    // ----------------------------------------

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

  private obtenerFiltrosAutomaticos(): Partial<FindAllMarcas> {

    const termino = this.searchForm.controls.termino.value.trim();

    const estado = this.searchForm.controls.isActive.value;

    const filtros: Partial<FindAllMarcas> = {

      name: this.filtrosAplicados().name,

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

  private obtenerTodosLosFiltros(): Partial<FindAllMarcas> {

    const valores = this.searchForm.getRawValue();

    const filtros: Partial<FindAllMarcas> = {};

    const termino = valores.termino.trim();

    const name = valores.name.trim();

    const description = valores.description.trim();


    if (termino) {

      filtros.termino = termino;

    }

    if (name) {

      filtros.name = name;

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

  private aplicarFiltros(filtros: Partial<FindAllMarcas>): void {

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
  // BUSCAR MARCAS
  // ==========================================

  buscarMarcas(): void {

    this.aplicarFiltros(

      this.obtenerTodosLosFiltros(),

    );

  }


  // ==========================================
  // LIMPIAR BÚSQUEDA
  // ==========================================

  limpiarBusqueda(): void {

    this.searchForm.reset({

      termino: '',

      name: '',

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

      this.marcasPerPage.set(limit);

    });

  }


  // ==========================================
  // MODAL NUEVA MARCA
  // ==========================================

  openNewModal(): void {

    this.limpiarNotificaciones();

    this.selectedMarcaId.set('new');

    this.marcaForm.reset({

      name: '',

      description: '',

      isActive: true,

    });

    this.marcaForm.markAsPristine();

    this.marcaForm.markAsUntouched();

    const modal = document.getElementById(
      'marca_modal',
    ) as HTMLDialogElement | null;

    modal?.showModal();

  }


  // ==========================================
  // MODAL EDITAR MARCA
  // ==========================================

  openEditModal(marca: Marca): void {

    this.limpiarNotificaciones();

    this.selectedMarcaId.set(marca._id);

    this.marcaForm.reset({

      name: marca.name,

      description: marca.description ?? '',

      isActive: marca.isActive,

    });

    this.marcaForm.markAsPristine();

    this.marcaForm.markAsUntouched();

    const modal = document.getElementById(
      'marca_modal',
    ) as HTMLDialogElement | null;

    modal?.showModal();

  }


  // ==========================================
  // CERRAR MODAL
  // ==========================================

  closeModal(): void {

    const modal = document.getElementById(
      'marca_modal',
    ) as HTMLDialogElement | null;

    modal?.close();

  }


  // ==========================================
  // GUARDAR / ACTUALIZAR MARCA
  // ==========================================

  async onSubmit(): Promise<void> {

    if (this.marcaForm.invalid || this.isPosting()) {

      this.marcaForm.markAllAsTouched();

      return;

    }

    this.isPosting.set(true);

    this.limpiarNotificaciones();

    try {

      const marcaLike = this.marcaForm.getRawValue();

      const esNuevo = this.selectedMarcaId() === 'new';


      // --------------------------------------
      // CREAR MARCA
      // --------------------------------------

      if (esNuevo) {

        await firstValueFrom(

          this.marcasService.createMarca({

            name: marcaLike.name.trim(),

            description: marcaLike.description.trim(),

          }),

        );

      } else {

        // ------------------------------------
        // ACTUALIZAR MARCA
        // ------------------------------------

        await firstValueFrom(

          this.marcasService.updateMarca(

            this.selectedMarcaId(),

            {

              name: marcaLike.name.trim(),

              description: marcaLike.description.trim(),

              isActive: marcaLike.isActive,

            },

          ),

        );

      }


      // --------------------------------------
      // NOTIFICACIÓN DE ÉXITO
      // --------------------------------------

      this.successMessage.set(

        esNuevo

          ? 'Marca creada correctamente.'

          : 'Marca actualizada correctamente.',

      );

      this.wasSaved.set(true);

      this.closeModal();


      // --------------------------------------
      // LIMPIAR FORMULARIO
      // --------------------------------------

      this.marcaForm.reset({

        name: '',

        description: '',

        isActive: true,

      });


      // --------------------------------------
      // RECARGAR MARCAS
      // --------------------------------------

      this.marcasResource.reload();


      // --------------------------------------
      // TEMPORIZADOR NOTIFICACIÓN
      // --------------------------------------

      this.limpiarTemporizador();

      this.notificacionTimer = setTimeout(() => {

        this.wasSaved.set(false);

      }, 4000);


    } catch (error: unknown) {

      console.error('Error al guardar marca:', error);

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

          return 'No tienes los permisos necesarios para realizar esta operación. Contáctate con el administrador del sistema.';


        case 404:

          return 'No se encontró la marca solicitada.';


        case 409:

          return 'La marca ya existe o genera un conflicto.';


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

    const control = this.marcaForm.get(fieldName);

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

      return fieldName === 'name'

        ? 'No puede superar los 80 caracteres.'

        : 'No puede superar los 250 caracteres.';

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
