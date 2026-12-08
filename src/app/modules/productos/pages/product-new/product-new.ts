
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  OnDestroy,
  signal,
} from '@angular/core';

import { HttpErrorResponse } from '@angular/common/http';

import {
  FormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';

import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import {
  rxResource,
  toObservable,
  toSignal,
} from '@angular/core/rxjs-interop';

import {
  distinctUntilChanged,
  firstValueFrom,
  map,
  of,
  switchMap,
} from 'rxjs';

import { ProductsService } from '../../services/products.service';
import { CategoriasService } from '../../services/categorias.service';
import { MarcasService } from '../../services/marcas.service';
import { UnidadService } from '../../services/unidad.service';

import { Product, ProductImage } from '../../interfaces/product.interface';
import { Categoria } from '../../interfaces/categorias.interface';
import { Marca } from '../../interfaces/marcas.interface';
import { Unidad } from '../../interfaces/unidad.interface';

import { FormUtils } from '../../../../utils/form-utils';
import { environment } from '../../../../../environments/environment.development';


interface NewProductImage {
  file: File;
  preview: string;
}

@Component({
  selector: 'app-product-new',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
  ],
  templateUrl: './product-new.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductNew implements OnDestroy {

  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  private readonly productsService = inject(ProductsService);
  private readonly categoriasService = inject(CategoriasService);
  private readonly marcasService = inject(MarcasService);
  private readonly unidadService = inject(UnidadService);

  private readonly apiUrl = environment.apiUrl;

  // =====================================================
  // ESTADOS
  // =====================================================

  readonly wasSaved = signal(false);
  readonly isPosting = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly isRemovingImage = signal<string | null>(null);

  readonly newImages = signal<NewProductImage[]>([]);
  readonly existingImages = signal<ProductImage[]>([]);

  readonly isEdit = computed(() => this.productId() !== 'new');

  readonly pageTitle = computed(() =>
    this.isEdit() ? 'Editar producto' : 'Nuevo producto',
  );

  // =====================================================
  // IDENTIFICADOR DEL PRODUCTO
  // =====================================================

  readonly productId = toSignal(
    this.route.paramMap.pipe(
      map(params => params.get('id') ?? 'new'),
      distinctUntilChanged(),
    ),
    { initialValue: 'new' },
  );

  private readonly productId$ = toObservable(this.productId);

  // =====================================================
  // FORMULARIO
  // =====================================================

  readonly form = this.fb.nonNullable.group({
    nombre: ['', [
      Validators.required,
      Validators.minLength(2),
      Validators.maxLength(150),
    ]],

    descripcion: ['', [
      Validators.maxLength(500),
    ]],

    stock: [0, [
      Validators.min(0),
    ]],

    precio: [0, [
      Validators.min(0),
    ]],

    costo: [0, [
      Validators.min(0),
    ]],

    cantidadAlerta: [1, [
      Validators.min(0),
    ]],

    slug: [''],
    codigo: [''],
    ubicacion: [''],

    unidadMedida: [''],
    marca: [''],
    category: [''],

    isActive: [true],
  });

  // =====================================================
  // RESOURCE: PRODUCTO
  // =====================================================

  readonly productResource = rxResource({
    stream: () =>
      this.productId$.pipe(
        switchMap(id =>
          id === 'new'
            ? of(null)
            : this.productsService.getProductById(id),
        ),
      ),
  });

  // =====================================================
  // RESOURCE: CATEGORÍAS
  // =====================================================

  readonly categoriasResource = rxResource({
    stream: () =>
      this.categoriasService.getCategorias({
        limit: 100,
        offset: 0,
        isActive: true,
      }),
  });

  readonly categorias = computed<Categoria[]>(
    () => this.categoriasResource.value()?.data ?? [],
  );

  // =====================================================
  // RESOURCE: MARCAS
  // =====================================================

  readonly marcasResource = rxResource({
    stream: () =>
      this.marcasService.getMarcas({
        limit: 100,
        offset: 0,
        isActive: true,
      }),
  });

  readonly marcas = computed<Marca[]>(
    () => this.marcasResource.value()?.data ?? [],
  );

  // =====================================================
  // RESOURCE: UNIDADES
  // =====================================================

  readonly unidadesResource = rxResource({
    stream: () =>
      this.unidadService.getUnidades({
        limit: 100,
        offset: 0,
        isActive: true,
      }),
  });

  readonly unidades = computed<Unidad[]>(
    () => this.unidadesResource.value()?.data ?? [],
  );

  // =====================================================
  // CONSTRUCTOR
  // =====================================================

  constructor() {

    effect(() => {

      const id = this.productId();

      if (id === 'new') {
        this.form.reset({
          nombre: '',
          descripcion: '',
          stock: 0,
          precio: 0,
          costo: 0,
          cantidadAlerta: 1,
          slug: '',
          codigo: '',
          ubicacion: '',
          unidadMedida: '',
          marca: '',
          category: '',
          isActive: true,
        });

        this.existingImages.set([]);
        return;
      }

      if (this.productResource.isLoading()) {
        return;
      }

      const product = this.productResource.value();

      if (!product) {
        return;
      }

      this.loadProduct(product);
    });
  }

  // =====================================================
  // CARGAR PRODUCTO
  // =====================================================

  private loadProduct(product: Product): void {

    this.form.patchValue({
      nombre: product.nombre ?? '',
      descripcion: product.descripcion ?? '',

      stock: product.stock ?? 0,
      precio: product.precio ?? 0,
      costo: product.costo ?? 0,
      cantidadAlerta: product.cantidadAlerta ?? 1,

      slug: product.slug ?? '',
      codigo: product.codigo ?? '',
      ubicacion: product.ubicacion ?? '',

      unidadMedida: this.getReferenceId(product.unidadMedida),
      marca: this.getReferenceId(product.marca),
      category: this.getReferenceId(product.category),

      isActive: product.isActive ?? true,
    });

    this.existingImages.set(product.images ?? []);
  }

  private getReferenceId(
    value: string | { _id: string } | null | undefined,
  ): string {
    if (!value) return '';

    return typeof value === 'string'
      ? value
      : value._id;
  }

  // =====================================================
  // IMÁGENES
  // =====================================================

  get totalImages(): number {
    return this.existingImages().length + this.newImages().length;
  }

  getImageUrl(imageName: string): string {
    return `${this.apiUrl}/products/getImageProduct/${encodeURIComponent(imageName)}`;
  }

  onFilesSelected(event: Event): void {

    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);

    if (!files.length) return;

    this.errorMessage.set(null);

    const available = 5 - this.totalImages;

    if (available <= 0) {
      this.errorMessage.set('Solo puedes registrar un máximo de 5 imágenes.');
      input.value = '';
      return;
    }

    const validTypes = [
      'image/jpeg',
      'image/png',
      'image/gif',
    ];

    const selected: NewProductImage[] = [];

    for (const file of files) {

      if (!validTypes.includes(file.type)) {
        this.errorMessage.set(
          `El archivo ${file.name} no tiene un formato permitido.`,
        );
        continue;
      }

      if (this.totalImages + selected.length >= 5) {
        this.errorMessage.set(
          'Has alcanzado el máximo de 5 imágenes por producto.',
        );
        break;
      }

      selected.push({
        file,
        preview: URL.createObjectURL(file),
      });
    }

    this.newImages.update(images => [
      ...images,
      ...selected,
    ]);

    input.value = '';
  }

  removeNewImage(index: number): void {

    const images = [...this.newImages()];
    const [removed] = images.splice(index, 1);

    if (removed) {
      URL.revokeObjectURL(removed.preview);
    }

    this.newImages.set(images);
  }

  async removeExistingImage(image: ProductImage): Promise<void> {

    if (this.isRemovingImage()) return;

    const confirmed = confirm(
      '¿Estás seguro de eliminar esta imagen? Esta acción no se puede deshacer.',
    );

    if (!confirmed) return;

    this.isRemovingImage.set(image._id);
    this.errorMessage.set(null);

    try {

      await firstValueFrom(
        this.productsService.removeProductImage(image._id),
      );

      this.existingImages.update(images =>
        images.filter(item => item._id !== image._id),
      );

    } catch (error) {

      this.errorMessage.set(
        this.getHttpErrorMessage(error),
      );

    } finally {
      this.isRemovingImage.set(null);
    }
  }

  // =====================================================
  // VALIDACIÓN
  // =====================================================

  getFieldError(field: string): string {

    const control = this.form.get(field);

    if (!control) return '';

    return FormUtils.getTextError(control) ?? '';
  }

  // =====================================================
  // GUARDAR PRODUCTO
  // =====================================================

  async onSubmit(): Promise<void> {

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    if (this.isPosting()) return;

    this.isPosting.set(true);
    this.errorMessage.set(null);
    this.wasSaved.set(false);

    try {

      const formData = new FormData();
      const value = this.form.getRawValue();

      // Datos generales
      formData.append('nombre', value.nombre.trim());

      if (value.descripcion.trim()) {
        formData.append('descripcion', value.descripcion.trim());
      }

      // Valores numéricos
      formData.append('stock', String(value.stock));
      formData.append('precio', String(value.precio));
      formData.append('costo', String(value.costo));
      formData.append('cantidadAlerta', String(value.cantidadAlerta));

      // Datos opcionales
      if (value.slug.trim()) {
        formData.append('slug', value.slug.trim());
      }

      if (value.codigo.trim()) {
        formData.append('codigo', value.codigo.trim());
      }

      if (value.ubicacion.trim()) {
        formData.append('ubicacion', value.ubicacion.trim());
      }

      // Relaciones
      if (value.unidadMedida) {
        formData.append('unidadMedida', value.unidadMedida);
      }

      if (value.marca) {
        formData.append('marca', value.marca);
      }

      if (value.category) {
        formData.append('category', value.category);
      }

      // Estado
      formData.append('isActive', String(value.isActive));

      // Imágenes nuevas
      for (const image of this.newImages()) {
        formData.append('files', image.file);
      }

      // Crear o actualizar
      if (this.isEdit()) {

        await firstValueFrom(
          this.productsService.updateProduct(
            this.productId(),
            formData,
          ),
        );

      } else {

        await firstValueFrom(
          this.productsService.createProduct(formData),
        );

      }

      this.wasSaved.set(true);

      this.clearNewImages();

      await this.router.navigate(['/productos']);

    } catch (error) {

      this.errorMessage.set(
        this.getHttpErrorMessage(error),
      );

    } finally {
      this.isPosting.set(false);
    }
  }

  // =====================================================
  // ERRORES HTTP
  // =====================================================

  private getHttpErrorMessage(error: unknown): string {

    if (error instanceof HttpErrorResponse) {

      const message = error.error?.message;

      if (Array.isArray(message)) {
        return message.join(', ');
      }

      if (typeof message === 'string') {
        return message;
      }

      return error.message || 'Ocurrió un error en el servidor.';
    }

    return 'No fue posible completar la operación.';
  }

  // =====================================================
  // LIMPIAR PREVIEWS
  // =====================================================

  private clearNewImages(): void {

    this.newImages().forEach(image => {
      URL.revokeObjectURL(image.preview);
    });

    this.newImages.set([]);
  }

  ngOnDestroy(): void {
    this.clearNewImages();
  }
}
