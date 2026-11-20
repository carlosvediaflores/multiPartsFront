import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from '@angular/core';
import { RouterLink } from '@angular/router';

type PaginationItem = number | 'ellipsis';

@Component({
  selector: 'app-pagination',
  imports: [RouterLink],
  templateUrl: './pagination.html',
  styleUrl: './pagination.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Pagination {
  pages = input(0);
  currentPage = input(1);

  previousPage = computed(() =>
    Math.max(this.currentPage() - 1, 1)
  );

  nextPage = computed(() =>
    Math.min(this.currentPage() + 1, this.pages())
  );

  getPagesList = computed<PaginationItem[]>(() => {
    const total = this.pages();
    const current = this.currentPage();

    if (total <= 0) return [];

    if (total <= 5) {
      return Array.from({ length: total }, (_, i) => i + 1);
    }

    // Primeras páginas
    if (current <= 3) {
      return [1, 2, 3, 'ellipsis', total - 1, total];
    }

    // Últimas páginas
    if (current >= total - 2) {
      return [1, 2, 'ellipsis', total - 2, total - 1, total];
    }

    // Páginas intermedias
    return [
      1,
      2,
      'ellipsis',
      current - 1,
      current,
      current + 1,
      'ellipsis',
      total - 1,
      total,
    ];
  });
}