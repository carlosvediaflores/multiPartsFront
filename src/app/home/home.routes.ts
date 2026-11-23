import { Routes } from '@angular/router';

import { HomeLayout } from './home-layout/home-layout';
import { HomePage } from './pages/home-page/home-page';

import { UsersList } from '../modules/users/pages/users-list/users-list';
import { NewUser } from '../modules/users/pages/new-user/new-user';

import { Permisos } from '../modules/users/pages/permisos/permisos';
import { Roles } from '../modules/users/pages/roles/roles';
import { RolDetail } from '../modules/users/pages/rol-detail/rol-detail';

export const homeRoutes: Routes = [

  {
    path: '',
    component: HomeLayout,
    children: [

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
      },

      {
        path: 'users/new',
        component: NewUser,
      },

      {
        path: 'users/:id',
        component: NewUser,
      },

      // ======================================
      // PERMISOS
      // ======================================

      {
        path: 'permisos',
        component: Permisos,
      },

      // ======================================
      // ROLES
      // ======================================

      {
        path: 'roles',
        component: Roles,
      },

      {
        path: 'roles/:id',
        component: RolDetail,
      },

    ],
  },

  {
    path: '**',
    redirectTo: '',
  },

];

export default homeRoutes;