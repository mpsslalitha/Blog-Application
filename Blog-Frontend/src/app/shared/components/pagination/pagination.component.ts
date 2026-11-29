import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { LucideAngularModule, ChevronLeft, ChevronRight } from 'lucide-angular';

@Component({
  selector: 'app-pagination',
  standalone: true,
  imports: [LucideAngularModule],
  template: `
    @if (totalPages() > 1) {
      <nav class="pagination" aria-label="Pagination">
        <button
          type="button"
          class="btn btn-secondary btn-sm"
          [disabled]="page() <= 0"
          (click)="pageChange.emit(page() - 1)"
        >
          <lucide-icon [img]="prevIcon" [size]="16" aria-hidden="true" />
          Previous
        </button>

        <p class="status">Page {{ page() + 1 }} of {{ totalPages() }}</p>

        <button
          type="button"
          class="btn btn-secondary btn-sm"
          [disabled]="page() >= totalPages() - 1"
          (click)="pageChange.emit(page() + 1)"
        >
          Next
          <lucide-icon [img]="nextIcon" [size]="16" aria-hidden="true" />
        </button>
      </nav>
    }
  `,
  styles: `
    .pagination {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 0.85rem;
      margin-top: var(--bs-space-5);
      padding-top: var(--bs-space-2);
    }

    .status {
      color: var(--bs-color-text-muted);
      font-size: var(--bs-text-sm);
      font-weight: 600;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaginationComponent {
  readonly page = input(0);
  readonly totalPages = input(0);
  readonly pageChange = output<number>();

  readonly prevIcon = ChevronLeft;
  readonly nextIcon = ChevronRight;

  readonly canGoPrev = computed(() => this.page() > 0);
  readonly canGoNext = computed(() => this.page() < this.totalPages() - 1);
}
