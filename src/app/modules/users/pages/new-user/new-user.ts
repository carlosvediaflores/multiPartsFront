/* 
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { firstValueFrom, map } from 'rxjs';

import { toSignal, toObservable } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { UserService } from '../../services/user.service';
import { Role } from '../../interfaces/roles.interface';
import { CommonModule, JsonPipe } from '@angular/common';

import { FormUtils } from '../../../../utils/form-utils';
import { User } from '../../../../auth/interfaces/user.interface';

@Component({
  selector: 'app-new-user',
  imports: [CommonModule,
    ReactiveFormsModule,
    RouterLink,
    JsonPipe],
  templateUrl: './new-user.html',
  styleUrl: './new-user.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NewUser {

  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly userService = inject(UserService);
  //private readonly rolesService = inject(RolesService);

  readonly FormUtils = FormUtils;

  readonly userId = signal('');
  readonly isLoading = signal(false);
  readonly isPosting = signal(false);
  readonly showPassword = signal(false);
  readonly wasSaved = signal(false);
  readonly errorMessage = signal('');

  readonly user = signal<User | null>(null);
  readonly roles = signal<Role[]>([]);

  readonly isNewUser = computed(() => this.userId() === 'new');

  readonly pageTitle = computed(() =>
    this.isNewUser() ? 'Registrar usuario' : 'Editar usuario'
  );

  readonly pageDescription = computed(() =>
    this.isNewUser()
      ? 'Registra un nuevo usuario en el sistema.'
      : 'Actualiza los datos y permisos del usuario.'
  );

  userForm = this.fb.nonNullable.group({
    nombre: ['', [Validators.required, Validators.minLength(2)]],
    apellidos: ['', [Validators.required, Validators.minLength(2)]],
    ci: ['', Validators.required],
    fechaNac: ['', Validators.required],
    direccion: ['', Validators.required],
    telefono: ['', Validators.required],
    password: [''],
    genero: ['MASCULINO', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    isActive: [true],
    roles: this.fb.nonNullable.control<string[]>([]),
  });

  async ngOnInit(): Promise<void> {
    this.userId.set(this.route.snapshot.paramMap.get('id') ?? '');

    if (!this.userId()) {
      this.errorMessage.set('No se especificó el identificador del usuario.');
      return;
    }

    this.configurePasswordValidators();

    await Promise.all([
      //this.loadRoles(),
      this.loadUser(),
    ]);
  }

  private configurePasswordValidators(): void {
    const passwordControl = this.userForm.controls.password;

    if (this.isNewUser()) {
      passwordControl.setValidators([
        Validators.required,
        Validators.minLength(6),
      ]);
    } else {
      passwordControl.setValidators([
        Validators.minLength(6),
      ]);
    }

    passwordControl.updateValueAndValidity({ emitEvent: false });
  }

  // private async loadRoles(): Promise<void> {
  //   try {
  //     const response = await firstValueFrom(
  //       this.rolesService.getRoles()
  //     );

  //     // Admite tanto un arreglo directo como una respuesta { roles: [] }.
  //     const result = response as unknown;

  //     if (Array.isArray(result)) {
  //       this.roles.set(result as Role[]);
  //     } else if (
  //       result !== null &&
  //       typeof result === 'object' &&
  //       'roles' in result &&
  //       Array.isArray((result as { roles: unknown }).roles)
  //     ) {
  //       this.roles.set(
  //         (result as { roles: Role[] }).roles
  //       );
  //     } else {
  //       this.roles.set([]);
  //     }
  //   } catch (error) {
  //     console.error('Error al cargar los roles:', error);
  //     this.errorMessage.set('No se pudieron cargar los roles.');
  //   }
  // }

  private async loadUser(): Promise<void> {
    if (this.isNewUser()) {
      return;
    }

    this.isLoading.set(true);

    try {
      const response = await firstValueFrom(
        this.userService.getUserById(this.userId())
      );

      // Si el endpoint devuelve { user: ... }, extraemos el usuario.
      const result = response as unknown;
      let loadedUser: User;

      if (
        result !== null &&
        typeof result === 'object' &&
        'user' in result
      ) {
        loadedUser = (result as { user: User }).user;
      } else {
        loadedUser = result as User;
      }

      if (!loadedUser) {
        throw new Error('No se encontró el usuario.');
      }

      this.user.set(loadedUser);
      this.setFormValue(loadedUser);
    } catch (error) {
      console.error('Error al cargar el usuario:', error);
      this.errorMessage.set(
        'No se pudieron cargar los datos del usuario.'
      );
    } finally {
      this.isLoading.set(false);
    }
  }

  private setFormValue(user: Partial<User>): void {
    const roleIds = (user.roles ?? []).map((role: any) =>
      typeof role === 'string' ? role : role._id
    ).filter(Boolean);

    const fecha = user.fechaNac
      ? this.formatDate(user.fechaNac)
      : '';

    this.userForm.patchValue({
      nombre: user.nombre ?? '',
      apellidos: user.apellidos ?? '',
      ci: user.ci ?? '',
      fechaNac: fecha,
      direccion: user.direccion ?? '',
      telefono: user.telefono ?? '',
      password: '',
      genero: user.genero ?? 'MASCULINO',
      email: user.email ?? '',
      isActive: user.isActive ?? true,
      roles: roleIds,
    });
  }

  private formatDate(value: string | Date): string {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return '';
    }

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  hasRole(roleId: string): boolean {
    return this.userForm.controls.roles.value.includes(roleId);
  }

  toggleRole(roleId: string, checked: boolean): void {
    const control = this.userForm.controls.roles;
    const selected = control.value;

    const updated = checked
      ? [...new Set([...selected, roleId])]
      : selected.filter(id => id !== roleId);

    control.setValue(updated);
    control.markAsDirty();
    control.markAsTouched();
  }

  togglePasswordVisibility(): void {
    this.showPassword.update(value => !value);
  }

  getFieldError(
    field: keyof typeof this.userForm.controls
  ): string {
    const control = this.userForm.controls[field];

    if (!control || !control.touched || !control.errors) {
      return '';
    }

    if (control.hasError('required')) {
      return 'Este campo es obligatorio.';
    }

    if (control.hasError('email')) {
      return 'Introduce un correo electrónico válido.';
    }

    if (control.hasError('minlength')) {
      const requiredLength =
        control.getError('minlength')?.requiredLength ?? 0;

      return `Debe contener al menos ${requiredLength} caracteres.`;
    }

    return 'Verifica el valor ingresado.';
  }

  async onSubmit(): Promise<void> {
    this.wasSaved.set(false);
    this.errorMessage.set('');

    if (this.userForm.invalid) {
      this.userForm.markAllAsTouched();
      return;
    }

    this.isPosting.set(true);

    try {
      const formValue = this.userForm.getRawValue();

      const payload: Record<string, unknown> = {
        nombre: formValue.nombre.trim(),
        apellidos: formValue.apellidos.trim(),
        ci: formValue.ci.trim(),
        fechaNac: formValue.fechaNac,
        direccion: formValue.direccion.trim(),
        telefono: formValue.telefono.trim(),
        genero: formValue.genero,
        email: formValue.email.trim().toLowerCase(),
        isActive: formValue.isActive,
        roles: formValue.roles,
      };

      // En edición, una contraseña vacía significa mantener la actual.
      if (formValue.password.trim()) {
        payload['password'] = formValue.password;
      }

      if (this.isNewUser()) {
        await firstValueFrom(
          this.userService.createUser(payload as Partial<User>)
        );
      } else {
        const currentUser = this.user();

        if (!currentUser?._id) {
          throw new Error('No se encontró el usuario que se va a editar.');
        }

        await firstValueFrom(
          this.userService.updateUser(
            currentUser._id,
            payload as Partial<User>
          )
        );
      }

      this.wasSaved.set(true);

      await this.router.navigate(['/users/list']);
    } catch (error: any) {
      console.error('Error al guardar usuario:', error);

      this.errorMessage.set(
        error?.error?.message ??
        error?.message ??
        'Ocurrió un error al guardar el usuario.'
      );
    } finally {
      this.isPosting.set(false);
    }
  }

  goBack(): void {
    this.router.navigate(['/users/list']);
  }

}
 */


import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  signal,
} from '@angular/core';


import { Role } from '../../interfaces/roles.interface';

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

import { UserService } from '../../services/user.service';




import { RolesService } from '../../services/roles.service';
import { FormErrorLabel } from '../../../../components/form-error-label/form-error-label';
import { FormUtils } from '../../../../utils/form-utils';
import { User } from '../../../../auth/interfaces/user.interface';
import { JsonPipe } from '@angular/common';

@Component({
  selector: 'app-new-user',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    FormErrorLabel,
    RouterLink,
    JsonPipe,
  ],
  templateUrl: './new-user.html',
  styleUrl: './new-user.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NewUser {

  // =========================================
  // INYECCIONES
  // =========================================

  private activatedRoute = inject(ActivatedRoute);
  private router = inject(Router);
  private fb = inject(FormBuilder);

  private userService = inject(UserService);
  private rolesService = inject(RolesService);

  // =========================================
  // ESTADOS
  // =========================================

  wasSaved = signal(false);
  isPosting = signal(false);
  showPassword = false;

  errorMessage = signal('');

  // =========================================
  // ID DE USUARIO DESDE LA RUTA
  // =========================================

  userId = toSignal(
    this.activatedRoute.paramMap.pipe(
      map(params => params.get('id') ?? 'new'),
      distinctUntilChanged(),
    ),
    {
      initialValue: 'new',
    },
  );

  userId$ = toObservable(this.userId);

  // =========================================
  // FORMULARIO
  // =========================================

  userForm = this.fb.nonNullable.group({

    nombre: ['', Validators.required],

    apellidos: ['', Validators.required],

    ci: ['', Validators.required],

    fechaNac: ['', Validators.required],

    direccion: ['', Validators.required],

    telefono: ['', Validators.required],

    password: [''],

    genero: ['MASCULINO', Validators.required],

    email: ['', [
      Validators.required,
      Validators.email,
    ]],

    isActive: [true],

    roles: [[] as User['roles']],

  });

  // =========================================
  // RECURSO DEL USUARIO
  // =========================================

  userResource = rxResource({
    stream: () =>
      this.userId$.pipe(

        distinctUntilChanged(),

        switchMap(id => {

          // Usuario nuevo: no consultar al backend.
          if (id === 'new') {
            return of({
              _id: 'new',
              nombre: '',
              apellidos: '',
              roles: [],
            } as unknown as User);
          }

          // Usuario existente: consultar por ID.
          return this.userService.getUserById(id);

        }),

      ),
  });

  // =========================================
  // RECURSO DE ROLES
  // =========================================

  rolesResource = rxResource({
    stream: () => this.rolesService.getRoles(),
  });

  // =========================================
  // CONSTRUCTOR
  // =========================================

  constructor() {

    effect(() => {

      const id = this.userId();
      const user = this.userResource.value();

      // Validaciones de contraseña según operación.
      this.setPasswordValidators(id === 'new');

      if (!user) return;

      // Evitar cargar datos anteriores mientras cambia el ID.
      if (id !== 'new' && user._id !== id) return;

      this.setFormValue(user);

    });

  }

  // =========================================
  // MODO NUEVO / EDICIÓN
  // =========================================

  isNewUser(): boolean {
    return this.userId() === 'new';
  }

  // =========================================
  // VALIDACIÓN DE CONTRASEÑA
  // =========================================

  private setPasswordValidators(isNew: boolean): void {

    const password = this.userForm.controls.password;

    if (isNew) {

      password.setValidators([
        Validators.required,
        Validators.minLength(6),
      ]);

    } else {

      password.setValidators([
        Validators.minLength(6),
      ]);

    }

    password.updateValueAndValidity({
      emitEvent: false,
    });

  }

  // =========================================
  // CARGAR DATOS EN EL FORMULARIO
  // =========================================

  private setFormValue(user: Partial<User>): void {

    this.userForm.reset({

      nombre: user.nombre ?? '',

      apellidos: user.apellidos ?? '',

      ci: user.ci ?? '',

      fechaNac: this.formatDate(user.fechaNac),

      direccion: user.direccion ?? '',

      telefono: user.telefono ?? '',

      password: '',

      genero: user.genero ?? 'MASCULINO',

      email: user.email ?? '',

      isActive: user.isActive ?? true,

      roles: user.roles ?? [],

    });

  }

  // Convierte la fecha a YYYY-MM-DD usando la fecha local.
  private formatDate(value: unknown): string {

    if (!value) return '';

    const date = new Date(value as string);

    if (Number.isNaN(date.getTime())) return '';

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;

  }

  // =========================================
  // ERRORES DE FORMULARIO
  // =========================================

  getFieldError(fieldName: string): string | null {

    const control = this.userForm.get(fieldName);

    if (!control || !control.touched) return null;

    const errors = control.errors ?? {};

    return Object.keys(errors).length
      ? FormUtils.getTextError(errors)
      : null;

  }

  // =========================================
  // CONTRASEÑA
  // =========================================

  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }

  // =========================================
  // ROLES
  // =========================================

  private getRoleId(role: any): string {

    if (typeof role === 'string') {
      return role;
    }

    return role?._id ?? '';

  }

  hasRole(roleId: string): boolean {

    const roles = this.userForm.controls.roles.value as any[];

    return roles.some(role => this.getRoleId(role) === roleId);

  }

  toggleRoles(role: Role): void {

    const control = this.userForm.controls.roles;

    const currentRoles = control.value as any[];

    const exists = currentRoles.some(
      current => this.getRoleId(current) === role._id,
    );

    const updatedRoles = exists

      ? currentRoles.filter(
        current => this.getRoleId(current) !== role._id,
      )

      : [
        ...currentRoles,
        role,
      ];

    control.setValue(updatedRoles as User['roles']);

    control.markAsDirty();

  }

  // =========================================
  // GUARDAR USUARIO
  // =========================================

  
async onSubmit(): Promise<void> {

  this.errorMessage.set('');
  this.userForm.markAllAsTouched();

  if (this.userForm.invalid || this.isPosting()) {
    return;
  }

  this.isPosting.set(true);

  try {

    const formValue = this.userForm.getRawValue();

    // Convertir los objetos Role en IDs de MongoDB.
    const roleIds = formValue.roles
      .map(role => this.getRoleId(role))
      .filter((id): id is string => !!id);

    // Preparar el objeto que recibirá el backend.
    const userData: any = {
      nombre: formValue.nombre.trim(),
      apellidos: formValue.apellidos.trim(),
      email: formValue.email.trim().toLowerCase(),
      ci: formValue.ci.trim(),
      telefono: formValue.telefono.trim(),
      direccion: formValue.direccion.trim(),
      genero: formValue.genero,
      isActive: formValue.isActive,
      roles: roleIds,
    };

    // Convertir fecha a formato ISO.
    if (formValue.fechaNac) {
      userData.fechaNac = new Date(
        `${formValue.fechaNac}T00:00:00`,
      ).toISOString();
    }

    // Enviar contraseña solamente cuando tenga contenido.
    if (formValue.password.trim()) {
      userData.password = formValue.password.trim();
    }

    if (this.isNewUser()) {

      // CREAR USUARIO
      await firstValueFrom(
        this.userService.createUser(userData),
      );

    } else {

      // ACTUALIZAR USUARIO
      const id = this.userId();

      await firstValueFrom(
        this.userService.updateUser(id, userData),
      );

    }

    this.wasSaved.set(true);

    await this.router.navigate(['/users']);

  } catch (error: any) {

    console.error('Error al guardar usuario:', error);

    const backendMessage = error?.error?.message;

    this.errorMessage.set(
      Array.isArray(backendMessage)
        ? backendMessage.join(', ')
        : backendMessage ||
          'No se pudo guardar la información del usuario.',
    );

  } finally {

    this.isPosting.set(false);

  }

}


}
