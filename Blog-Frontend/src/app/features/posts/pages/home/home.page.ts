import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  catchError,
  debounceTime,
  distinctUntilChanged,
  EMPTY,
  forkJoin,
  Subject,
  switchMap,
  tap,
} from 'rxjs';
import { Category } from '../../../../core/models/category.model';
import { Post } from '../../../../core/models/post.model';
import { Tag } from '../../../../core/models/tag.model';
import { ErrorHandlerService } from '../../../../core/services/error-handler.service';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { ErrorStateComponent } from '../../../../shared/components/error-state/error-state.component';
import { PaginationComponent } from '../../../../shared/components/pagination/pagination.component';
import { SkeletonCardComponent } from '../../../../shared/components/skeleton-card/skeleton-card.component';
import { ExcerptPipe } from '../../../../shared/pipes/excerpt.pipe';
import { ImageSrcPipe } from '../../../../shared/pipes/image-src.pipe';
import { ReadingTimePipe } from '../../../../shared/pipes/reading-time.pipe';
import { CategoryService } from '../../../categories/services/category.service';
import { TagService } from '../../../tags/services/tag.service';
import {
  PostFilterState,
  PostFiltersComponent,
} from '../../components/post-filters/post-filters.component';
import { PostListComponent } from '../../components/post-list/post-list.component';
import { PostService } from '../../services/post.service';
import {
  DEFAULT_POST_FILTERS,
  hasActivePostFilters,
  parsePostQuery,
  toFilterApiParams,
  toQueryParams,
} from '../../utils/post-filter-query';

const PAGE_SIZE = 9;

@Component({
  selector: 'app-home-page',
  standalone: true,
  imports: [
    DatePipe,
    RouterLink,
    ExcerptPipe,
    ImageSrcPipe,
    ReadingTimePipe,
    PostFiltersComponent,
    PostListComponent,
    PaginationComponent,
    SkeletonCardComponent,
    EmptyStateComponent,
    ErrorStateComponent,
  ],
  templateUrl: './home.page.html',
  styleUrl: './home.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomePage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly postService = inject(PostService);
  private readonly categoryService = inject(CategoryService);
  private readonly tagService = inject(TagService);
  private readonly errorHandler = inject(ErrorHandlerService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly titleInput$ = new Subject<string>();

  readonly loading = signal(true);
  readonly errorMessage = signal<string | null>(null);
  readonly posts = signal<Post[]>([]);
  readonly totalPages = signal(0);
  readonly totalElements = signal(0);
  readonly page = signal(0);
  readonly categories = signal<Category[]>([]);
  readonly tags = signal<Tag[]>([]);
  readonly filters = signal<PostFilterState>({ ...DEFAULT_POST_FILTERS });

  readonly hasActiveFilters = computed(() => hasActivePostFilters(this.filters()));

  /** Spotlight the newest published post on page 1 when no search filters are active. */
  readonly featuredPost = computed(() => {
    if (this.page() > 0 || this.hasActiveFilters()) {
      return null;
    }
    return this.posts()[0] ?? null;
  });

  readonly feedPosts = computed(() => {
    const featured = this.featuredPost();
    const posts = this.posts();
    if (!featured || posts.length <= 1) {
      return featured ? [] : posts;
    }
    return posts.filter((post) => post.id !== featured.id);
  });

  ngOnInit(): void {
    this.loadTaxonomy();
    this.bindTitleDebounce();
    this.bindQueryDrivenPosts();
  }

  onTitleChange(title: string): void {
    this.titleInput$.next(title);
  }

  onCategoryChange(categoryId: number | null): void {
    void this.patchQuery({ categoryId, page: 0 });
  }

  onTagChange(tagId: number | null): void {
    void this.patchQuery({ tagId, page: 0 });
  }

  onSortChange(sort: {
    sortBy: PostFilterState['sortBy'];
    direction: PostFilterState['direction'];
  }): void {
    void this.patchQuery({ ...sort, page: 0 });
  }

  onClearFilters(): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {},
    });
  }

  onPageChange(page: number): void {
    void this.patchQuery({ page });
  }

  retry(): void {
    this.fetchPosts(this.filters(), this.page());
  }

  private loadTaxonomy(): void {
    forkJoin({
      categories: this.categoryService.getAll(),
      tags: this.tagService.getAll(),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ categories, tags }) => {
          this.categories.set(categories);
          this.tags.set(tags);
        },
        error: () => {
          this.categories.set([]);
          this.tags.set([]);
        },
      });
  }

  private fetchPosts(filters: PostFilterState, page: number): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.postService
      .filterPosts(toFilterApiParams(filters, page, PAGE_SIZE))
      .pipe(
        catchError((error: unknown) => {
          this.errorMessage.set(
            this.errorHandler.getMessage(error, 'Unable to load published posts.')
          );
          this.posts.set([]);
          this.totalPages.set(0);
          this.totalElements.set(0);
          this.loading.set(false);
          return EMPTY;
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((result) => {
        this.posts.set(result.content);
        this.totalPages.set(result.totalPages);
        this.totalElements.set(result.totalElements);
        this.loading.set(false);
      });
  }

  private bindTitleDebounce(): void {
    this.titleInput$
      .pipe(debounceTime(350), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe((title) => {
        void this.patchQuery({ title, page: 0 });
      });
  }

  private bindQueryDrivenPosts(): void {
    this.route.queryParamMap
      .pipe(
        tap((params) => {
          const parsed = parsePostQuery(params);
          this.filters.set(parsed.filters);
          this.page.set(parsed.page);
        }),
        switchMap((params) => {
          const parsed = parsePostQuery(params);
          this.loading.set(true);
          this.errorMessage.set(null);

          return this.postService.filterPosts(
            toFilterApiParams(parsed.filters, parsed.page, PAGE_SIZE)
          ).pipe(
            catchError((error: unknown) => {
              this.errorMessage.set(
                this.errorHandler.getMessage(error, 'Unable to load published posts.')
              );
              this.posts.set([]);
              this.totalPages.set(0);
              this.totalElements.set(0);
              this.loading.set(false);
              return EMPTY;
            })
          );
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((result) => {
        this.posts.set(result.content);
        this.totalPages.set(result.totalPages);
        this.totalElements.set(result.totalElements);
        this.loading.set(false);
      });
  }

  private patchQuery(patch: Partial<PostFilterState> & { page?: number }): Promise<boolean> {
    const current = this.filters();
    const nextFilters: PostFilterState = {
      title: patch.title ?? current.title,
      categoryId: patch.categoryId !== undefined ? patch.categoryId : current.categoryId,
      tagId: patch.tagId !== undefined ? patch.tagId : current.tagId,
      sortBy: patch.sortBy ?? current.sortBy,
      direction: patch.direction ?? current.direction,
    };
    const nextPage = patch.page ?? this.page();

    return this.router.navigate([], {
      relativeTo: this.route,
      queryParams: toQueryParams(nextFilters, nextPage),
      replaceUrl: false,
    });
  }
}
