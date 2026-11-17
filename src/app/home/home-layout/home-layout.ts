import { Component, HostListener, inject, signal } from '@angular/core';
import { ThemeService } from '../../core/services/theme.service';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-home-layout',
  imports: [RouterOutlet, RouterLinkActive, RouterLink,],
  templateUrl: './home-layout.html',
  styleUrl: './home-layout.css',
})
export class HomeLayout {

  readonly themeService = inject(ThemeService);

  // SIDEBAR
  sidebarOpen = signal(false);

  // SUBMENUS
  clientesOpen = signal(false);
  oportunidadesOpen = signal(false);

  // ACCIONES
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
  toggleClientes(): void {
    this.clientesOpen.update(value => !value);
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

}
