/* import { Injectable, signal, effect } from '@angular/core';

export type Theme =
  | 'light'
  | 'dark'
  | 'system';

@Injectable({
  providedIn: 'root'
})
export class ThemeService {

  theme = signal<Theme>('light');

  constructor() {

    const savedTheme = localStorage.getItem('theme') as Theme | null;

    this.theme.set(savedTheme ?? 'system');

    effect(() => {

      const selectedTheme = this.theme();

      const resolvedTheme =
        selectedTheme === 'system'
          ? window.matchMedia('(prefers-color-scheme: dark)').matches
            ? 'dark'
            : 'light'
          : selectedTheme;

      document.documentElement.setAttribute(
        'data-theme',
        resolvedTheme
      );

      localStorage.setItem('theme', selectedTheme);

    });

  }

  setTheme(theme: Theme) {
    this.theme.set(theme);
  }
} */
import { Injectable, signal } from '@angular/core';

export type AppTheme = 'light' | 'dark';

@Injectable({
  providedIn: 'root'
})
export class ThemeService {

  theme = signal<AppTheme>('light');

  constructor() {
    this.initTheme();
  }

  private initTheme(): void {

    const savedTheme = localStorage.getItem('theme');

    if (savedTheme === 'light' || savedTheme === 'dark') {
      this.setTheme(savedTheme);
      return;
    }

    const prefersDark = window.matchMedia(
      '(prefers-color-scheme: dark)'
    ).matches;

    this.setTheme(prefersDark ? 'dark' : 'light');
  }

  setTheme(theme: AppTheme): void {

    this.theme.set(theme);

    document.documentElement.setAttribute(
      'data-theme',
      theme
    );

    localStorage.setItem('theme', theme);
  }

  toggleTheme(): void {

    this.setTheme(
      this.theme() === 'dark' ? 'light' : 'dark'
    );

  }

  isDark(): boolean {
    return this.theme() === 'dark';
  }

}
