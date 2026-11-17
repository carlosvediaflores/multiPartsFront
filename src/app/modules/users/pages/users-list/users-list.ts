import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { toSignal, toObservable, rxResource } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink, RouterLinkActive } from '@angular/router';
import { map, combineLatest, switchMap, tap } from 'rxjs';
import { UsersResponse } from '../../interfaces/user.interface';
import { UserService } from '../../services/user.service';
import { Pagination } from '../../../../shared/components/pagination/pagination';

@Component({
  selector: 'app-users-list',
  imports: [RouterLink,Pagination],
  templateUrl: './users-list.html',
  styleUrl: './users-list.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UsersList {
  //  userService = inject(UserService);
  // public users = signal<UsersResponse[] | null>(null);



  // route = inject(ActivatedRoute);
  // currentPage = toSignal(
  //   this.route.queryParamMap.pipe(

  //     map((params) =>
  //       params.get('page')
  //         ? +params.get('page')!
  //         : 1
  //     ),

  //     map((page) =>
  //       isNaN(page)
  //         ? 1
  //         : page
  //     )
  //   ),
  //   {
  //     initialValue: 1,
  //   }
  // );

  // usersPerPage = signal(10);
  //    currentPage$ = toObservable(this.currentPage);

  //   usersPerPage$ =
  //   toObservable(this.usersPerPage);

  // usersResource = rxResource({
  //   stream: () =>
  //     combineLatest([
  //       this.currentPage$,
  //       this.usersPerPage$,
  //     ]).pipe(

  //       switchMap(([ page, limit]) =>
  //         this.userService.getUsers({
         
  //           offset: (page - 1) * limit,
  //           limit,
  //         })
  //       )
  //     ),
  // });

   userService = inject(UserService);
  public users = signal<UsersResponse[] | null>(null);



  route = inject(ActivatedRoute);
  currentPage = toSignal(
    this.route.queryParamMap.pipe(

      map((params) =>
        params.get('page')
          ? +params.get('page')!
          : 1
      ),

      map((page) =>
        isNaN(page)
          ? 1
          : page
      )
    ),
    {
      initialValue: 1,
    }
  );

  usersPerPage = signal(10);
     currentPage$ = toObservable(this.currentPage);

    usersPerPage$ =
    toObservable(this.usersPerPage);

  usersResource = rxResource({
    stream: () =>
      combineLatest([
        this.currentPage$,
        this.usersPerPage$,
      ]).pipe(

        switchMap(([ page, limit]) =>
          this.userService.getUsers({
         
            offset: (page - 1) * limit,
            limit,
          })
        )
      )
      .pipe(tap((resp) => console.log('users', resp))),
  });

}
