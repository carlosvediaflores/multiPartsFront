import { Component, HostListener, inject, signal } from '@angular/core';
import { ThemeService } from '../../core/services/theme.service';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { HasPermissionDirective } from '../../auth/directives/has-permission.directive';
import { AuthService } from '../../auth/services/auth.service';
import { UserProfile } from '../../shared/components/user-profile/user-profile';

@Component({
  selector: 'app-home-layout',
  imports: [
    RouterOutlet,
    RouterLinkActive,
    RouterLink,
    HasPermissionDirective,
    UserProfile
  ],
  templateUrl: './home-layout.html',
  styleUrl: './home-layout.css',
})
export class HomeLayout {
  readonly router = inject(Router);

  readonly themeService = inject(ThemeService);
  readonly authService = inject(AuthService);

  // SIDEBAR
  sidebarOpen = signal(false);

  // SUBMENUS
  usuariosOpen = signal(false);
  clientesOpen = signal(false);
  oportunidadesOpen = signal(false);
  productosOpen = signal(false);

  // ACCIONES SIDEBAR
  openSidebar(): void {
    this.sidebarOpen.set(true);
  }

  closeSidebar(): void {
    this.sidebarOpen.set(false);
  }

  toggleSidebar(): void {
    this.sidebarOpen.update(value => !value);
  }

  // SUBMENUS
  toggleUsuarios(): void {
    this.usuariosOpen.update(value => !value);
  }

  toggleClientes(): void {
    this.clientesOpen.update(value => !value);
  }

  toggleProductos(): void {
    this.productosOpen.update(value => !value);
  }

  toggleOportunidades(): void {
    this.oportunidadesOpen.update(value => !value);
  }

  // TEMA
  toggleTheme(): void {
    this.themeService.toggleTheme();
  }

  // RESPONSIVE
  @HostListener('window:resize')
  onResize(): void {
    if (window.innerWidth >= 768) {
      this.sidebarOpen.set(false);
    }
  }

  logout(): void {
    this.authService.logout().subscribe({
      next: () => {
        this.router.navigateByUrl('/auth/login');
      },
      error: (error) => {
        console.error('Error al cerrar la sesión:', error);

        // El AuthService limpia el estado local mediante finalize().
        this.router.navigateByUrl('/auth/login');
      },
    });
  }
}