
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
  Categoria,
  FindAllCategorias,
} from '../../interfaces/categorias.interface';

import { CategoriasService } from '../../services/categorias.service';

import { Pagination } from '../../../../shared/components/pagination/pagination';

import { FormErrorLabel } from '../../../../components/form-error-label/form-error-label';


@Component({
  selector: 'app-categorias',
  imports: [
    ReactiveFormsModule,
    Pagination,
    FormErrorLabel,
  ],
  templateUrl: './categorias.html',
  styleUrl: './categorias.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Categorias implements OnDestroy {

  private readonly categoriasService = inject(CategoriasService);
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

  categoriasPerPage = signal(10);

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

  private readonly categoriasPerPage$ = toObservable(
    this.categoriasPerPage,
  );


  // ==========================================
  // BÚSQUEDA
  // ==========================================

  busquedaAvanzada = signal(false);

  filtrosAplicados = signal<Partial<FindAllCategorias>>({});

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
  // RECURSO DE CATEGORÍAS
  // ==========================================

  categoriasResource = rxResource({

    stream: () =>

      combineLatest([

        this.currentPage$,

        this.categoriasPerPage$,

        this.filtrosAplicados$,

      ]).pipe(

        switchMap(([page, limit, filtros]) =>

          this.categoriasService.getCategorias({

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

  totalCategorias = computed(
    () => this.categoriasResource.value()?.total ?? 0,
  );

  totalPages = computed(
    () => this.categoriasResource.value()?.pages ?? 1,
  );

  totalActivas = computed(
    () => this.categoriasResource.value()?.activeCount ?? 0,
  );

  totalInactivas = computed(
    () => this.categoriasResource.value()?.inactiveCount ?? 0,
  );

  categoriasActuales = computed(
    () => this.categoriasResource.value()?.data ?? [],
  );


  // ==========================================
  // FORMULARIO CREAR / EDITAR
  // ==========================================

  selectedCategoriaId = signal('new');

  categoriaForm = this.fb.nonNullable.group({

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

  private obtenerFiltrosAutomaticos(): Partial<FindAllCategorias> {

    const termino = this.searchForm.controls.termino.value.trim();

    const estado = this.searchForm.controls.isActive.value;

    const filtros: Partial<FindAllCategorias> = {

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

  private obtenerTodosLosFiltros(): Partial<FindAllCategorias> {

    const valores = this.searchForm.getRawValue();

    const filtros: Partial<FindAllCategorias> = {};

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

  private aplicarFiltros(filtros: Partial<FindAllCategorias>): void {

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
  // BUSCAR CATEGORÍAS
  // ==========================================

  buscarCategorias(): void {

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

      this.categoriasPerPage.set(limit);

    });

  }


  // ==========================================
  // MODAL NUEVA CATEGORÍA
  // ==========================================

  openNewModal(): void {

    this.limpiarNotificaciones();

    this.selectedCategoriaId.set('new');

    this.categoriaForm.reset({

      name: '',

      description: '',

      isActive: true,

    });

    this.categoriaForm.markAsPristine();

    this.categoriaForm.markAsUntouched();

    const modal = document.getElementById(
      'categoria_modal',
    ) as HTMLDialogElement | null;

    modal?.showModal();

  }


  // ==========================================
  // MODAL EDITAR CATEGORÍA
  // ==========================================

  openEditModal(categoria: Categoria): void {

    this.limpiarNotificaciones();

    this.selectedCategoriaId.set(categoria._id);

    this.categoriaForm.reset({

      name: categoria.name,

      description: categoria.description ?? '',

      isActive: categoria.isActive,

    });

    this.categoriaForm.markAsPristine();

    this.categoriaForm.markAsUntouched();

    const modal = document.getElementById(
      'categoria_modal',
    ) as HTMLDialogElement | null;

    modal?.showModal();

  }


  // ==========================================
  // CERRAR MODAL
  // ==========================================

  closeModal(): void {

    const modal = document.getElementById(
      'categoria_modal',
    ) as HTMLDialogElement | null;

    modal?.close();

  }


  // ==========================================
  // GUARDAR / ACTUALIZAR CATEGORÍA
  // ==========================================

  async onSubmit(): Promise<void> {

    if (this.categoriaForm.invalid || this.isPosting()) {

      this.categoriaForm.markAllAsTouched();

      return;

    }

    this.isPosting.set(true);

    this.limpiarNotificaciones();

    try {

      const categoriaLike = this.categoriaForm.getRawValue();

      const esNuevo = this.selectedCategoriaId() === 'new';


      // --------------------------------------
      // CREAR CATEGORÍA
      // --------------------------------------

      if (esNuevo) {

        await firstValueFrom(

          this.categoriasService.createCategoria({

            name: categoriaLike.name.trim(),

            description: categoriaLike.description.trim(),

          }),

        );

      } else {

        // ------------------------------------
        // ACTUALIZAR CATEGORÍA
        // ------------------------------------

        await firstValueFrom(

          this.categoriasService.updateCategoria(

            this.selectedCategoriaId(),

            {

              name: categoriaLike.name.trim(),

              description: categoriaLike.description.trim(),

              isActive: categoriaLike.isActive,

            },

          ),

        );

      }


      // --------------------------------------
      // NOTIFICACIÓN DE ÉXITO
      // --------------------------------------

      this.successMessage.set(

        esNuevo

          ? 'Categoría creada correctamente.'

          : 'Categoría actualizada correctamente.',

      );

      this.wasSaved.set(true);

      this.closeModal();


      // --------------------------------------
      // LIMPIAR FORMULARIO
      // --------------------------------------

      this.categoriaForm.reset({

        name: '',

        description: '',

        isActive: true,

      });


      // --------------------------------------
      // RECARGAR CATEGORÍAS
      // --------------------------------------

      this.categoriasResource.reload();


      // --------------------------------------
      // TEMPORIZADOR NOTIFICACIÓN
      // --------------------------------------

      this.limpiarTemporizador();

      this.notificacionTimer = setTimeout(() => {

        this.wasSaved.set(false);

      }, 4000);


    } catch (error: unknown) {

      console.error('Error al guardar categoría:', error);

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

          return 'No se encontró la categoría solicitada.';


        case 409:

          return 'La categoría ya existe o genera un conflicto.';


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

    const control = this.categoriaForm.get(fieldName);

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
