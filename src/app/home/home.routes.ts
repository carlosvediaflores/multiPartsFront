
import { Routes } from '@angular/router';

import { HomeLayout } from './home-layout/home-layout';
import { HomePage } from './pages/home-page/home-page';

import { UsersList } from '../modules/users/pages/users-list/users-list';
import { NewUser } from '../modules/users/pages/new-user/new-user';

import { Permisos } from '../modules/users/pages/permisos/permisos';
import { Roles } from '../modules/users/pages/roles/roles';
import { RolDetail } from '../modules/users/pages/rol-detail/rol-detail';



import { AuthenticatedGuard } from '../auth/guards/authenticated.guard';
import { PermissionGuard } from '../auth/guards/permission.guard';
import { Categorias } from '../modules/productos/pages/categorias/categorias';
import { Marcas } from '../modules/productos/pages/marcas/marcas';
import { UnidadMedida } from '../modules/productos/pages/unidad-medida/unidad-medida';
import { ProductsList } from '../modules/productos/pages/products-list/products-list';
import { ProductNew } from '../modules/productos/pages/product-new/product-new';

export const homeRoutes: Routes = [
  {
    path: '',
    component: HomeLayout,
    canMatch: [AuthenticatedGuard],
    children: [

      // ======================================
      // DASHBOARD
      // ======================================

      {
        path: '',
        component: HomePage,
      },

      // ======================================
      // USUARIOS
      // ======================================

      {
        path: 'users',
        component: UsersList,
        canMatch: [PermissionGuard],
        data: {
          permissions: [
            { urn: '/api/users', method: 'GET' },
          ],
        },
      },

      {
        path: 'users/new',
        component: NewUser,
        canMatch: [PermissionGuard],
        data: {
          permissions: [
            { urn: '/api/users', method: 'POST' },
          ],
        },
      },

      {
        path: 'users/:id',
        component: NewUser,
        canMatch: [PermissionGuard],
        data: {
          permissions: [
            { urn: '/api/users/:id', method: 'GET' },
            { urn: '/api/users/:id', method: 'PATCH' },
          ],
        },
      },

      // ======================================
      // PERMISOS
      // ======================================

      {
        path: 'permisos',
        component: Permisos,
        canMatch: [PermissionGuard],
        data: {
          permissions: [
            { urn: '/api/permisos', method: 'GET' },
          ],
        },
      },

      // ======================================
      // ROLES
      // ======================================

      {
        path: 'roles',
        component: Roles,
        canMatch: [PermissionGuard],
        data: {
          permissions: [
            { urn: '/api/roles', method: 'GET' },
          ],
        },
      },

      {
        path: 'roles/:id',
        component: RolDetail,
        canMatch: [PermissionGuard],
        data: {
          permissions: [
            { urn: '/api/roles/:id', method: 'GET' },
            { urn: '/api/roles/:id', method: 'PATCH' },
          ],
        },
      },

      // ======================================
      // PRODUCTOS
      // ======================================

      // LISTADO DE PRODUCTOS
      {
        path: 'productos',
        component: ProductsList,
        canMatch: [PermissionGuard],
        data: {
          permissions: [
            { urn: '/api/products', method: 'GET' },
          ],
        },
      },

      {
        path: 'productos/new',
        component: ProductNew,
        canMatch: [PermissionGuard],
        data: {
          permissions: [
            { urn: '/api/users', method: 'POST' },
          ],
        },
      },

      {
        path: 'productos/:id',
        component: ProductNew,
        canMatch: [PermissionGuard],
        data: {
          permissions: [
            { urn: '/api/products/:id', method: 'GET' },
            { urn: '/api/products/:id', method: 'PATCH' },
          ],
        },
      },

      // CATEGORÍAS
      {
        path: 'productos/categorias',
        component: Categorias,
        canMatch: [PermissionGuard],
        data: {
          permissions: [
            { urn: '/api/categories', method: 'GET' },
            { urn: '/api/categories', method: 'POST' },
            { urn: '/api/categories/:id', method: 'PATCH' },
          ],
        },
      },

      // MARCAS
      {
        path: 'productos/marcas',
        component: Marcas,
        canMatch: [PermissionGuard],
        data: {
          permissions: [
            { urn: '/api/marcas', method: 'GET' },
            { urn: '/api/marcas', method: 'POST' },
            { urn: '/api/marcas/:id', method: 'PATCH' },
          ],
        },
      },

      // UNIDADES
      {
        path: 'productos/unidades',
        component: UnidadMedida,
        canMatch: [PermissionGuard],
        data: {
          permissions: [
            { urn: '/api/unidad', method: 'GET' },
            { urn: '/api/unidad', method: 'POST' },
            { urn: '/api/unidad/:id', method: 'PATCH' },
          ],
        },
      },

    ],
  },

  {
    path: '**',
    redirectTo: '',
  },
];

export default homeRoutes;
