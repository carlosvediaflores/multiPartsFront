import {
  ChangeDetectionStrategy,
  Component,
  inject,
  signal,
} from '@angular/core';

import { Router, RouterLink } from '@angular/router';
import {
  ReactiveFormsModule,
  FormBuilder,
  Validators,
} from '@angular/forms';

import { finalize } from 'rxjs';

import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login-page',
  standalone: true,
  imports: [ ReactiveFormsModule],
  templateUrl: './login-page.html',
  styleUrl: './login-page.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoginPage {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);

  showPassword = signal(false);
  isPosting = signal(false);
  hasError = signal(false);
  errorMessage = signal('');

  loginForm = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
  });

  togglePasswordVisibility(): void {
    this.showPassword.update(value => !value);
  }

  onSubmit(): void {
    if (this.loginForm.invalid || this.isPosting()) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.hasError.set(false);
    this.errorMessage.set('');
    this.isPosting.set(true);

    const { email, password } = this.loginForm.getRawValue();

    this.authService
      .login(email, password)
      .pipe(finalize(() => this.isPosting.set(false)))
      .subscribe({
        next: isAuthenticated => {
          if (isAuthenticated) {
            this.router.navigateByUrl('/main');
            return;
          }

          this.showError('Correo electrónico o contraseña incorrectos.');
        },
        error: () => {
          this.showError('No fue posible conectar con el servidor.');
        },
      });
  }

  private showError(message: string): void {
    this.errorMessage.set(message);
    this.hasError.set(true);
  }
}