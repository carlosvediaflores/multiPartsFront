import { Component, computed, inject, input } from '@angular/core';
import { AuthService } from '../../../auth/services/auth.service';
import { UserAvatar } from '../user-avatar/user-avatar';


@Component({
  selector: 'app-user-profile',
  standalone: true,
  imports: [UserAvatar],
  templateUrl: './user-profile.html',
  styleUrl: './user-profile.css',
})
export class UserProfile {

  private readonly authService = inject(AuthService);

  readonly variant = input<'sidebar' | 'header'>('sidebar');

  readonly user = this.authService.user;

  readonly fullName = computed(() => {
    const user = this.user();

    if (!user) return 'Usuario';

    return `${user.nombre ?? ''} ${user.apellidos ?? ''}`.trim() || 'Usuario';
  });

  readonly initials = computed(() => {
    const user = this.user();

    if (!user) return 'US';

    const nombre = user.nombre?.trim().charAt(0) ?? '';
    const apellido = user.apellidos?.trim().charAt(0) ?? '';

    return `${nombre}${apellido}`.toUpperCase() || 'US';
  });

  readonly role = computed(() => {
    const roles = this.user()?.roles ?? [];

    return roles.find(role => role.isActive)?.name ?? 'Sin rol asignado';
  });

  readonly foto = computed(() => this.user()?.foto ?? null);

}