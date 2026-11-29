import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule, ArrowUpDown, Search, X } from 'lucide-angular';
import { Category } from '../../../../core/models/category.model';
import { Tag } from '../../../../core/models/tag.model';

export interface PostFilterState {
  title: string;
  categoryId: number | null;
  tagId: number | null;
  sortBy: 'publishedAt' | 'createdAt' | 'title';
  direction: 'ASC' | 'DESC';
}

@Component({
  selector: 'app-post-filters',
  standalone: true,
  imports: [FormsModule, LucideAngularModule],
  templateUrl: './post-filters.component.html',
  styleUrl: './post-filters.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PostFiltersComponent {
  readonly categories = input<Category[]>([]);
  readonly tags = input<Tag[]>([]);
  readonly filters = input.required<PostFilterState>();
  readonly hasActiveFilters = input(false);

  readonly titleChange = output<string>();
  readonly categoryChange = output<number | null>();
  readonly tagChange = output<number | null>();
  readonly sortChange = output<{
    sortBy: PostFilterState['sortBy'];
    direction: PostFilterState['direction'];
  }>();
  readonly clearFilters = output<void>();

  readonly searchIcon = Search;
  readonly clearIcon = X;
  readonly sortIcon = ArrowUpDown;

  readonly selectedCategoryName = computed(() => {
    const id = this.filters().categoryId;
    if (id == null) {
      return null;
    }
    return this.categories().find((category) => category.id === id)?.name ?? `Category #${id}`;
  });

  readonly selectedTagName = computed(() => {
    const id = this.filters().tagId;
    if (id == null) {
      return null;
    }
    return this.tags().find((tag) => tag.id === id)?.name ?? `Tag #${id}`;
  });

  onSortSelect(value: string): void {
    const [sortBy, direction] = value.split(':') as [
      PostFilterState['sortBy'],
      PostFilterState['direction'],
    ];
    this.sortChange.emit({ sortBy, direction });
  }
}
