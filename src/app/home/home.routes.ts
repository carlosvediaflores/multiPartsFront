import { Routes } from "@angular/router";
import { HomeLayout } from "./home-layout/home-layout";
import { HomePage } from "./pages/home-page/home-page";
import { UsersList } from "../modules/users/pages/users-list/users-list";
import { NewUser } from "../modules/users/pages/new-user/new-user";




export const homeRoutes: Routes = [
  {
    path: '',
    component: HomeLayout,
    children: [
      {
        path: '',
        component: HomePage,
      },

      {
        path: 'users',
        component: UsersList,
      },

      {
        path: 'user-new',
        component: NewUser,
      }


    ],
  },

  {
    path: '**',
    redirectTo: '',
  },
];

export default homeRoutes;