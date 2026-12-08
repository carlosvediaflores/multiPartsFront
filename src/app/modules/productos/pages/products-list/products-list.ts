
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';

import {
  FormBuilder,
  ReactiveFormsModule,
} from '@angular/forms';

import {
  ActivatedRoute,
  Router,
  RouterLink,
} from '@angular/router';

import {
  rxResource,
  takeUntilDestroyed,
  toObservable,
  toSignal,
} from '@angular/core/rxjs-interop';

import {
  EMPTY,
  Observable,
  combineLatest,
  debounceTime,
  distinctUntilChanged,
  expand,
  filter,
  finalize,
  map,
  merge,
  reduce,
  switchMap,
} from 'rxjs';

import { DatePipe, DecimalPipe, JsonPipe } from '@angular/common';

import { ProductsService, ProductFilters } from '../../services/products.service';

import { CategoriasService } from '../../services/categorias.service';
import { MarcasService } from '../../services/marcas.service';
import { UnidadService } from '../../services/unidad.service';

import { Pagination } from '../../../../shared/components/pagination/pagination';
import { HasPermissionDirective } from '../../../../auth/directives/has-permission.directive';
import { Product } from '../../interfaces/product.interface';


@Component({
  selector: 'app-products-list',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    Pagination,
    HasPermissionDirective,
    DecimalPipe,
    DecimalPipe,
    DatePipe,
  ],
  templateUrl: './products-list.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductsList {

  // ======================================
  // INYECCIONES
  // ======================================

  private readonly productsService = inject(ProductsService);
  private readonly categoriasService = inject(CategoriasService);
  private readonly marcasService = inject(MarcasService);
  private readonly unidadService = inject(UnidadService);

  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);


  // ======================================
  // CARGAR TODAS LAS PÁGINAS
  // ======================================

  private cargarTodos<T>(
    obtenerPagina: (options: {
      limit: number;
      offset: number;
      isActive?: boolean;
    }) => Observable<{
      data: T[];
      total: number;
    }>,
  ): Observable<T[]> {

    const limit = 100;

    return obtenerPagina({
      limit,
      offset: 0,
      //isActive: true,
    }).pipe(

      expand((respuesta, indice) => {

        const siguienteOffset = (indice + 1) * limit;

        if (siguienteOffset >= respuesta.total) {
          return EMPTY;
        }

        return obtenerPagina({
          limit,
          offset: siguienteOffset,
          //isActive: true,
        });

      }),

      reduce(
        (acumulado, respuesta) => [
          ...acumulado,
          ...(respuesta.data ?? []),
        ],
        [] as T[],
      ),

    );

  }

  // ======================================
  // MODAL DETALLE DE PRODUCTO
  // ======================================

  productoSeleccionado = signal<Product | null>(null);

  cargandoDetalle = signal(false);

  errorDetalle = signal('');

  // ======================================
  // CATEGORÍAS
  // ======================================

  categorias = toSignal(

    this.cargarTodos(
      options => this.categoriasService.getCategorias(options),
    ),

    { initialValue: [] },

  );


  // ======================================
  // MARCAS
  // ======================================

  marcas = toSignal(

    this.cargarTodos(
      options => this.marcasService.getMarcas(options),
    ),

    { initialValue: [] },

  );


  // ======================================
  // UNIDADES DE MEDIDA
  // ======================================

  unidades = toSignal(

    this.cargarTodos(
      options => this.unidadService.getUnidades(options),
    ),

    { initialValue: [] },

  );


  // ======================================
  // ESTADOS
  // ======================================

  busquedaAvanzada = signal(false);

  productsPerPage = signal(10);

  filtrosAplicados = signal<ProductFilters>({});


  // ======================================
  // FORMULARIO
  // ======================================

  searchForm = this.fb.group({

    termino: [''],

    // Filtros de clasificación
    category: [''],
    marca: [''],
    unidadMedida: [''],

    // Información del producto
    nombre: [''],
    descripcion: [''],
    codigo: [''],
    slug: [''],
    ubicacion: [''],

    // Stock
    deCantidad: [''],
    ACantidad: [''],

    // Precio de venta
    dePrecioVenta: [''],
    APrecioVenta: [''],

    // Costo de compra
    dePrecioCompra: [''],
    APrecioCompra: [''],

    // Cantidad de alerta
    deCantidadAlert: [''],
    aCantidadAlert: [''],

    // Estado
    isActive: [''],

  });


  // ======================================
  // PAGINACIÓN
  // ======================================

  currentPage = toSignal(

    this.route.queryParamMap.pipe(

      map(params => Number(params.get('page')) || 1),

      map(page => Math.max(1, page)),

    ),

    { initialValue: 1 },

  );

  currentPage$ = toObservable(this.currentPage);

  productsPerPage$ = toObservable(this.productsPerPage);

  filtrosAplicados$ = toObservable(this.filtrosAplicados);


  // ======================================
  // BÚSQUEDA BÁSICA AUTOMÁTICA
  // ======================================

  private busquedaBasica$ = merge(

    this.searchForm.controls.termino.valueChanges.pipe(
      debounceTime(400),
    ),

    this.searchForm.controls.isActive.valueChanges,

    this.searchForm.controls.category.valueChanges,

    this.searchForm.controls.marca.valueChanges,

    this.searchForm.controls.unidadMedida.valueChanges,

  ).pipe(

    filter(() => !this.busquedaAvanzada()),

    map(() => this.obtenerFiltrosBasicos()),

    distinctUntilChanged(

      (anterior, actual) =>
        JSON.stringify(anterior) === JSON.stringify(actual),

    ),

    takeUntilDestroyed(this.destroyRef),

  );


  // ======================================
  // CONSULTA DE PRODUCTOS
  // ======================================

  productsResource = rxResource({

    stream: () =>

      combineLatest([

        this.currentPage$,

        this.productsPerPage$,

        this.filtrosAplicados$,

      ]).pipe(

        switchMap(([page, limit, filtros]) =>

          this.productsService.getProducts({

            ...filtros,

            limit,

            offset: (page - 1) * limit,

          }),

        ),

      ),

  });


  // ======================================
  // CONSTRUCTOR
  // ======================================

  constructor() {

    this.busquedaBasica$.subscribe(filtros => {

      this.aplicarFiltros(filtros);

    });

  }


  // ======================================
  // OBTENER FILTROS BÁSICOS
  // ======================================

  private obtenerFiltrosBasicos(): ProductFilters {

    const values = this.searchForm.getRawValue();

    const filtros: ProductFilters = {

      termino: values.termino?.trim() || undefined,

      category: values.category || undefined,

      marca: values.marca || undefined,

      unidadMedida: values.unidadMedida || undefined,

      isActive:
        values.isActive === ''
          ? undefined
          : values.isActive === 'true',

    };

    return this.limpiarFiltros(filtros);

  }


  // ======================================
  // OBTENER FILTROS AVANZADOS
  // ======================================

  private obtenerFiltros(): ProductFilters {

    const values = this.searchForm.getRawValue();

    const filtros: ProductFilters = {

      termino: values.termino?.trim() || undefined,

      nombre: values.nombre?.trim() || undefined,

      descripcion: values.descripcion?.trim() || undefined,

      codigo: values.codigo?.trim() || undefined,

      slug: values.slug?.trim() || undefined,

      ubicacion: values.ubicacion?.trim() || undefined,

      // Clasificación
      category: values.category || undefined,

      marca: values.marca || undefined,

      unidadMedida: values.unidadMedida || undefined,

      // Stock
      deCantidad: this.toNumber(values.deCantidad),

      ACantidad: this.toNumber(values.ACantidad),

      // Precio de venta
      dePrecioVenta: this.toNumber(values.dePrecioVenta),

      APrecioVenta: this.toNumber(values.APrecioVenta),

      // Costo de compra
      dePrecioCompra: this.toNumber(values.dePrecioCompra),

      APrecioCompra: this.toNumber(values.APrecioCompra),

      // Cantidad de alerta
      deCantidadAlert: this.toNumber(values.deCantidadAlert),

      aCantidadAlert: this.toNumber(values.aCantidadAlert),

      // Estado
      isActive:
        values.isActive === ''
          ? undefined
          : values.isActive === 'true',

    };

    return this.limpiarFiltros(filtros);

  }


  // ======================================
  // CONVERTIR A NÚMERO
  // ======================================

  private toNumber(value: unknown): number | undefined {

    if (
      value === null ||
      value === undefined ||
      value === ''
    ) {
      return undefined;
    }

    if (
      typeof value === 'string' &&
      value.trim() === ''
    ) {
      return undefined;
    }

    const number = Number(value);

    return Number.isFinite(number)
      ? number
      : undefined;

  }


  // ======================================
  // LIMPIAR FILTROS
  // ======================================

  private limpiarFiltros(
    filtros: ProductFilters,
  ): ProductFilters {

    return Object.fromEntries(

      Object.entries(filtros).filter(

        ([, value]) =>
          value !== undefined &&
          value !== null &&
          value !== '',

      ),

    ) as ProductFilters;

  }


  // ======================================
  // APLICAR FILTROS
  // ======================================

  private async aplicarFiltros(
    filtros: ProductFilters,
  ): Promise<void> {

    if (this.currentPage() !== 1) {

      await this.router.navigate([], {

        relativeTo: this.route,

        queryParams: {
          page: 1,
        },

        queryParamsHandling: 'merge',

      });

    }

    this.filtrosAplicados.set(filtros);

  }


  // ======================================
  // BÚSQUEDA AVANZADA
  // ======================================

  async buscarProductos(): Promise<void> {

    const filtros = this.obtenerFiltros();

    await this.aplicarFiltros(filtros);

    console.log('Filtros aplicados:', filtros);

  }


  // ======================================
  // LIMPIAR BÚSQUEDA
  // ======================================

  async limpiarBusqueda(): Promise<void> {

    this.searchForm.reset({

      termino: '',

      category: '',
      marca: '',
      unidadMedida: '',

      nombre: '',
      descripcion: '',
      codigo: '',
      slug: '',
      ubicacion: '',

      deCantidad: '',
      ACantidad: '',

      dePrecioVenta: '',
      APrecioVenta: '',

      dePrecioCompra: '',
      APrecioCompra: '',

      deCantidadAlert: '',
      aCantidadAlert: '',

      isActive: '',

    });

    this.busquedaAvanzada.set(false);

    if (this.currentPage() !== 1) {

      await this.router.navigate([], {

        relativeTo: this.route,

        queryParams: {
          page: 1,
        },

        queryParamsHandling: 'merge',

      });

    }

    this.filtrosAplicados.set({});

  }


  // ======================================
  // CAMBIAR REGISTROS POR PÁGINA
  // ======================================

  async changePageSize(event: Event): Promise<void> {

    const limit = Number(
      (event.target as HTMLSelectElement).value,
    );

    if (![10, 20, 50, 100].includes(limit)) {
      return;
    }

    this.productsPerPage.set(limit);

    if (this.currentPage() !== 1) {

      await this.router.navigate([], {

        relativeTo: this.route,

        queryParams: {
          page: 1,
        },

        queryParamsHandling: 'merge',

      });

    }

  }


  // ======================================
  // MOSTRAR / OCULTAR FILTROS
  // ======================================

  toggleBusquedaAvanzada(): void {

    this.busquedaAvanzada.update(value => !value);

  }

  // ======================================
  // VER DETALLE DEL PRODUCTO
  // ======================================

  verProducto(id: string): void {

    this.productoSeleccionado.set(null);
    this.errorDetalle.set('');
    this.cargandoDetalle.set(true);

    this.productsService.getProductById(id).pipe(

      takeUntilDestroyed(this.destroyRef),

      finalize(() => {
        this.cargandoDetalle.set(false);
      }),

    ).subscribe({

      next: (producto) => {
        this.productoSeleccionado.set(producto);
      },

      error: (error) => {

        console.error('Error al obtener producto:', error);

        this.errorDetalle.set(
          error.error?.message || 'No se pudo obtener el detalle del producto.',
        );

      },

    });

  }


  // ======================================
  // CERRAR MODAL
  // ======================================

  cerrarDetalle(): void {

    this.productoSeleccionado.set(null);
    this.errorDetalle.set('');

  }

  // ======================================
  // IMÁGENES DE PRODUCTOS
  // ======================================

 getImageUrl(imageName: string): string {
  return this.productsService.getProductImageUrl(imageName);
}

}
