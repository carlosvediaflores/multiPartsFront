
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
  combineLatest,
  debounceTime,
  distinctUntilChanged,
  filter,
  map,
  merge,
  startWith,
  switchMap,
} from 'rxjs';

import { UserService } from '../../services/user.service';
import { Pagination } from '../../../../shared/components/pagination/pagination';
import { HasPermissionDirective } from '../../../../auth/directives/has-permission.directive';

type UserFilters = Record<string, string | boolean | undefined>;

interface UsersResponse {
  users: any[];
  count: number;
  pages: number;
  activeCount: number;
  inactiveCount: number;
}

@Component({
  selector: 'app-users-list',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    Pagination,
    HasPermissionDirective,
  ],
  templateUrl: './users-list.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UsersList {

  private readonly userService = inject(UserService);
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  // ======================================
  // ESTADOS
  // ======================================

  busquedaAvanzada = signal(false);

  usersPerPage = signal(10);

  filtrosAplicados = signal<UserFilters>({});

  // Evita aplicar búsquedas automáticas mientras
  // se está trabajando con filtros avanzados.
  modoAvanzado = toObservable(this.busquedaAvanzada);

  // ======================================
  // FORMULARIO
  // ======================================

  searchForm = this.fb.group({
    termino: [''],

    nombre: [''],
    apellidos: [''],
    email: [''],
    ci: [''],
    telefono: [''],
    direccion: [''],
    genero: [''],

    isActive: [''],

    deFechaNac: [''],
    alFechaNac: [''],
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

  usersPerPage$ = toObservable(this.usersPerPage);

  filtrosAplicados$ = toObservable(this.filtrosAplicados);

  // ======================================
  // BÚSQUEDA BÁSICA AUTOMÁTICA
  // ======================================

  private busquedaBasica$ = merge(

    // Término: espera 400 ms después de escribir.
    this.searchForm.controls.termino.valueChanges.pipe(
      debounceTime(400),
    ),

    // Género: consulta inmediatamente al cambiar.
    this.searchForm.controls.genero.valueChanges,

    // Estado: consulta inmediatamente al cambiar.
    this.searchForm.controls.isActive.valueChanges,

  ).pipe(

    // No ejecutar búsqueda automática en modo avanzado.
    filter(() => !this.busquedaAvanzada()),

    map(() => this.obtenerFiltrosBasicos()),

    distinctUntilChanged(
      (anterior, actual) =>
        JSON.stringify(anterior) === JSON.stringify(actual),
    ),

    takeUntilDestroyed(this.destroyRef),

  );

  // ======================================
  // CONSULTA INICIAL Y PAGINACIÓN
  // ======================================

  usersResource = rxResource({
    stream: () =>
      combineLatest([
        this.currentPage$,
        this.usersPerPage$,
        this.filtrosAplicados$,
      ]).pipe(

        switchMap(([page, limit, filtros]) => {

          const params = {
            ...filtros,
            limit,
            offset: (page - 1) * limit,
          };

          return this.userService.getUsers(params);

        }),

      ),
  });

  // ======================================
  // CONSTRUCTOR
  // ======================================

  constructor() {

    // Búsqueda automática básica.
    this.busquedaBasica$
      .subscribe(filtros => {

        this.aplicarFiltros(filtros);

      });

  }

  // ======================================
  // OBTENER FILTROS BÁSICOS
  // ======================================

  private obtenerFiltrosBasicos(): UserFilters {

    const values = this.searchForm.getRawValue();

    const filtros: UserFilters = {

      termino: values.termino?.trim() || undefined,

      genero: values.genero || undefined,

      isActive:
        values.isActive === ''
          ? undefined
          : values.isActive === 'true',

    };

    return this.limpiarFiltros(filtros);

  }

  // ======================================
  // OBTENER TODOS LOS FILTROS
  // ======================================

  private obtenerFiltros(): UserFilters {

    const values = this.searchForm.getRawValue();

    const filtros: UserFilters = {

      termino: values.termino?.trim() || undefined,

      nombre: values.nombre?.trim() || undefined,
      apellidos: values.apellidos?.trim() || undefined,
      email: values.email?.trim() || undefined,
      ci: values.ci?.trim() || undefined,
      telefono: values.telefono?.trim() || undefined,
      direccion: values.direccion?.trim() || undefined,

      genero: values.genero || undefined,

      deFechaNac: values.deFechaNac || undefined,
      alFechaNac: values.alFechaNac || undefined,

      isActive:
        values.isActive === ''
          ? undefined
          : values.isActive === 'true',

    };

    return this.limpiarFiltros(filtros);

  }

  // ======================================
  // ELIMINAR VALORES VACÍOS
  // ======================================

  private limpiarFiltros(filtros: UserFilters): UserFilters {

    return Object.fromEntries(

      Object.entries(filtros).filter(
        ([, value]) =>
          value !== undefined &&
          value !== null &&
          value !== '',
      ),

    ) as UserFilters;

  }

  // ======================================
  // APLICAR FILTROS
  // ======================================

  private async aplicarFiltros(filtros: UserFilters): Promise<void> {

    // Si no estamos en página 1, primero regresamos.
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

  async buscarUsuarios(): Promise<void> {

    const filtros = this.obtenerFiltros();

    await this.aplicarFiltros(filtros);

  }

  // ======================================
  // LIMPIAR BÚSQUEDA
  // ======================================

  async limpiarBusqueda(): Promise<void> {

    this.searchForm.reset({
      termino: '',
      nombre: '',
      apellidos: '',
      email: '',
      ci: '',
      telefono: '',
      direccion: '',
      genero: '',
      isActive: '',
      deFechaNac: '',
      alFechaNac: '',
    });

    // Salir del modo avanzado.
    this.busquedaAvanzada.set(false);

    // Regresar a la primera página.
    if (this.currentPage() !== 1) {

      await this.router.navigate([], {
        relativeTo: this.route,
        queryParams: {
          page: 1,
        },
        queryParamsHandling: 'merge',
      });

    }

    // Limpiar todos los filtros aplicados.
    this.filtrosAplicados.set({});

  }

  // ======================================
  // CAMBIAR CANTIDAD POR PÁGINA
  // ======================================

  async changePageSize(event: Event): Promise<void> {

    const limit = Number(
      (event.target as HTMLSelectElement).value,
    );

    if (![10, 20, 50, 100].includes(limit)) {
      return;
    }

    this.usersPerPage.set(limit);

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
  // MOSTRAR / OCULTAR FILTROS AVANZADOS
  // ======================================

  toggleBusquedaAvanzada(): void {

    this.busquedaAvanzada.update(value => !value);

  }

}
