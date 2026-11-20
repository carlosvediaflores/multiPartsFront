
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

import {
  ActivatedRoute,
  Router,
  RouterLink,
} from '@angular/router';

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
  merge,
  switchMap,
} from 'rxjs';


import {
  Permiso,
  PermisosResponse,
} from '../../interfaces/permisos.interface';


import { PermisosService } from '../../services/permisos.service';
import { Pagination } from '../../../../shared/components/pagination/pagination';
import { FormErrorLabel } from '../../../../components/form-error-label/form-error-label';

@Component({
  selector: 'app-permisos',
  imports: [
    Pagination,
    RouterLink,
    ReactiveFormsModule,
    FormErrorLabel,
  ],
  templateUrl: './permisos.html',
  styleUrl: './permisos.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Permisos {
  private permisosService = inject(PermisosService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private fb = inject(FormBuilder);

  // ==========================================
  // ESTADO DEL LISTADO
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

  private currentPage$ = toObservable(this.currentPage);
  private permisosPerPage$ = toObservable(this.permisosPerPage);

  busquedaAvanzada = signal(false);

  filtrosAplicados = signal<Record<string, string>>({});

  private filtrosAplicados$ = toObservable(this.filtrosAplicados);

  // ==========================================
  // FORMULARIO DE BÚSQUEDA
  // ==========================================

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
  // MODAL CREAR / EDITAR
  // ==========================================

  selectedPermisoId = signal('new');

  isPosting = signal(false);
  wasSaved = signal(false);
  successMessage = signal('');

  permisoForm = this.fb.nonNullable.group({
    name: ['', Validators.required],
    description: ['', Validators.required],
    method: ['', Validators.required],
    urn: ['', Validators.required],
  });

  // ==========================================
  // CONSTRUCTOR
  // ==========================================

  constructor() {
    // Búsqueda automática únicamente por nombre.
    // Los filtros avanzados no generan peticiones al escribir.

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
    this.aplicarFiltros(this.obtenerTodosLosFiltros());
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

    // Al cerrar la búsqueda avanzada, se conservan únicamente
    // los filtros básicos y se aplican automáticamente.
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
  // MODAL: NUEVO PERMISO
  // ==========================================

  openNewModal(): void {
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
  // MODAL: EDITAR PERMISO
  // ==========================================

  openEditModal(permiso: Permiso): void {
    this.selectedPermisoId.set(permiso._id);

    this.permisoForm.reset({
      name: permiso.name,
      description: permiso.description,
      method: permiso.method,
      urn: permiso.urn,
    });

    const modal = document.getElementById(
      'permiso_modal',
    ) as HTMLDialogElement | null;

    modal?.showModal();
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
          ? 'Permiso creado correctamente'
          : 'Permiso actualizado correctamente',
      );

      this.wasSaved.set(true);

      const modal = document.getElementById(
        'permiso_modal',
      ) as HTMLDialogElement | null;

      modal?.close();

      this.permisoForm.reset({
        name: '',
        description: '',
        method: '',
        urn: '',
      });

      this.permisosResource.reload();

      setTimeout(() => {
        this.wasSaved.set(false);
      }, 3000);

    } finally {
      this.isPosting.set(false);
    }
  }

  // ==========================================
  // VALIDACIONES
  // ==========================================

  getFieldError(fieldName: string): string | null {
    const control = this.permisoForm.get(fieldName);

    if (!control?.touched) {
      return null;
    }

    if (control.hasError('required')) {
      return 'Campo requerido';
    }

    return null;
  }
}