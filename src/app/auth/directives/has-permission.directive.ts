
import {
  Directive,
  effect,
  inject,
  input,
} from '@angular/core';

import { TemplateRef, ViewContainerRef } from '@angular/core';

import {
  AuthService,
  PermissionRequirement,
} from '../services/auth.service';

@Directive({
  selector: '[hasPermission]',
  standalone: true,
})
export class HasPermissionDirective {

  private readonly templateRef =
    inject(TemplateRef<unknown>);

  private readonly viewContainer =
    inject(ViewContainerRef);

  private readonly authService =
    inject(AuthService);

  // Permiso requerido desde el HTML
  hasPermission = input.required<PermissionRequirement>();

  private isVisible = false;

  constructor() {

    effect(() => {

      const requirement = this.hasPermission();

      const hasAccess = this.authService.hasPermission(
        requirement.urn,
        requirement.method,
      );

      if (hasAccess && !this.isVisible) {

        this.viewContainer.createEmbeddedView(
          this.templateRef,
        );

        this.isVisible = true;

      } else if (!hasAccess && this.isVisible) {

        this.viewContainer.clear();

        this.isVisible = false;

      }

    });

  }

}
