import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Observable } from 'rxjs';
import { Category } from '../../../../core/models/category.model';
import { PostImage } from '../../../../core/models/post-image.model';
import { PostRequest } from '../../../../core/models/post.model';
import { Tag } from '../../../../core/models/tag.model';
import { ErrorHandlerService } from '../../../../core/services/error-handler.service';
import { ImageSrcPipe } from '../../../../shared/pipes/image-src.pipe';
import { articleContentRequired, isHtmlContent, plainText } from '../../utils/article-content.util';
import { validateImageFile } from '../../utils/image-file.util';
import { ArticleEditorComponent } from '../article-editor/article-editor.component';

@Component({
  selector: 'app-post-editor',
  standalone: true,
  imports: [ReactiveFormsModule, FormsModule, ArticleEditorComponent, ImageSrcPipe],
  templateUrl: './post-editor.component.html',
  styleUrl: './post-editor.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PostEditorComponent {
  readonly categories = input<Category[]>([]);
  readonly tags = input<Tag[]>([]);
  readonly initialValue = input<Partial<PostRequest> | null>(null);
  readonly submitting = input(false);
  readonly coverImage = input<PostImage | null>(null);
  readonly uploadInline = input<((file: File) => Observable<PostImage>) | null>(null);
  readonly uploadCover = input<((file: File) => Observable<PostImage>) | null>(null);
  readonly clearCoverRequest = input<(() => Observable<void>) | null>(null);
  readonly assignCover = input<((imageId: number) => Observable<PostImage>) | null>(null);

  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);
  private readonly errorHandler = inject(ErrorHandlerService);
  private readonly articleEditor = viewChild(ArticleEditorComponent);

  readonly titleCount = signal(0);
  readonly contentCount = signal(0);
  readonly selectedTagCount = signal(0);
  readonly selectedCategoryId = signal<number | null>(null);
  readonly tagQuery = signal('');
  readonly categoryQuery = signal('');
  readonly coverOverride = signal<PostImage | null>(null);
  readonly coverRemoved = signal(false);
  readonly coverPreview = signal<string | null>(null);
  readonly coverError = signal<string | null>(null);
  readonly coverBusy = signal(false);

  readonly shownCover = computed(() => {
    if (this.coverOverride()) {
      return this.coverOverride();
    }
    if (this.coverRemoved()) {
      return null;
    }
    return this.coverImage();
  });

  readonly form = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.maxLength(200)]],
    content: ['', [articleContentRequired]],
    categoryId: [null as number | null, [Validators.required]],
    tagIds: [[] as number[]],
  });

  readonly filteredCategories = computed(() => {
    const query = this.categoryQuery().trim().toLowerCase();
    const items = this.categories();
    if (!query) {
      return items;
    }
    return items.filter(
      (category) =>
        category.name.toLowerCase().includes(query) || category.slug.toLowerCase().includes(query)
    );
  });

  readonly filteredTags = computed(() => {
    const query = this.tagQuery().trim().toLowerCase();
    const items = this.tags();
    if (!query) {
      return items;
    }
    return items.filter(
      (tag) => tag.name.toLowerCase().includes(query) || tag.slug.toLowerCase().includes(query)
    );
  });

  readonly selectedCategoryName = computed(() => {
    const id = this.selectedCategoryId();
    if (id == null) {
      return null;
    }
    return this.categories().find((category) => category.id === id)?.name ?? null;
  });

  constructor() {
    effect(() => {
      const value = this.initialValue();
      if (!value) {
        return;
      }

      this.form.setValue({
        title: value.title ?? '',
        content: value.content ?? '',
        categoryId: value.categoryId ?? null,
        tagIds: value.tagIds ?? [],
      });
      this.form.markAsPristine();
      this.titleCount.set((value.title ?? '').length);
      this.contentCount.set((value.content ?? '').length);
      this.selectedTagCount.set((value.tagIds ?? []).length);
      this.selectedCategoryId.set(value.categoryId ?? null);
    });

    this.form.controls.title.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((value) => this.titleCount.set(value.length));

    this.form.controls.content.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((value) => this.contentCount.set(plainText(value).length));

    this.form.controls.tagIds.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((ids) => this.selectedTagCount.set(ids.length));

    this.form.controls.categoryId.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((id) => this.selectedCategoryId.set(id));
  }

  get title() {
    return this.form.controls.title;
  }

  get content() {
    return this.form.controls.content;
  }

  get categoryId() {
    return this.form.controls.categoryId;
  }

  get tagIds() {
    return this.form.controls.tagIds;
  }

  get isDirty(): boolean {
    return this.form.dirty;
  }

  get isValid(): boolean {
    return this.form.valid;
  }

  markAllTouched(): void {
    this.form.markAllAsTouched();
  }

  markPristine(): void {
    this.form.markAsPristine();
  }

  getRequestValue(): PostRequest | null {
    const liveContent = this.articleEditor()?.getHtml() ?? '';
    const current = this.content.value;
    if (liveContent && (isHtmlContent(current) || /<img\b/i.test(liveContent))) {
      this.content.setValue(liveContent);
    }

    if (this.form.invalid) {
      this.markAllTouched();
      return null;
    }

    const raw = this.form.getRawValue();
    if (raw.categoryId == null) {
      return null;
    }

    return {
      title: raw.title.trim(),
      content: raw.content,
      categoryId: raw.categoryId,
      tagIds: raw.tagIds,
    };
  }

  selectCategory(categoryId: number): void {
    if (this.submitting()) {
      return;
    }
    this.categoryId.setValue(categoryId);
    this.categoryId.markAsDirty();
    this.categoryId.markAsTouched();
    this.selectedCategoryId.set(categoryId);
  }

  isCategorySelected(categoryId: number): boolean {
    return this.selectedCategoryId() === categoryId;
  }

  isTagSelected(tagId: number): boolean {
    return this.tagIds.value.includes(tagId);
  }

  toggleTag(tagId: number, checked: boolean): void {
    const current = new Set(this.tagIds.value);
    if (checked) {
      current.add(tagId);
    } else {
      current.delete(tagId);
    }
    this.tagIds.setValue([...current]);
    this.tagIds.markAsDirty();
  }

  onCategoryQuery(value: string): void {
    this.categoryQuery.set(value);
  }

  onTagQuery(value: string): void {
    this.tagQuery.set(value);
  }

  clearCategoryQuery(): void {
    this.categoryQuery.set('');
  }

  clearTagQuery(): void {
    this.tagQuery.set('');
  }

  onCoverFile(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file || this.submitting()) {
      return;
    }

    const problem = validateImageFile(file);
    if (problem) {
      this.coverError.set(problem);
      return;
    }

    const upload = this.uploadCover();
    if (!upload) {
      this.coverError.set('Add a title and category before choosing a cover image.');
      return;
    }

    const preview = URL.createObjectURL(file);
    this.coverPreview.set(preview);
    this.coverBusy.set(true);
    this.coverError.set(null);
    upload(file)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (image) => {
          this.coverOverride.set(image);
          this.coverRemoved.set(false);
          this.coverBusy.set(false);
          this.releasePreview();
        },
        error: (error: unknown) => {
          this.coverBusy.set(false);
          this.releasePreview();
          this.coverError.set(this.failureMessage(error, 'Unable to upload the cover image.'));
        },
      });
  }

  removeCover(): void {
    const current = this.shownCover();
    const clear = this.clearCoverRequest();
    this.coverRemoved.set(true);
    this.coverOverride.set(null);
    if (!current || !clear) {
      return;
    }
    clear()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        error: (error: unknown) => {
          this.coverRemoved.set(false);
          this.coverError.set(this.failureMessage(error, 'Unable to remove the cover image.'));
        },
      });
  }

  onImageRemoved(imageId: number): void {
    if (this.shownCover()?.imageId === imageId) {
      this.removeCover();
    }
  }

  applySuggestedTitle(title: string): void {
    const value = title.trim().slice(0, 200);
    if (!value || this.submitting()) {
      return;
    }
    this.title.setValue(value);
    this.title.markAsDirty();
    this.title.markAsTouched();
  }

  addSuggestedTags(names: string[]): void {
    if (this.submitting()) {
      return;
    }
    const byName = new Map(this.tags().map((tag) => [tag.name.trim().toLowerCase(), tag.id]));
    const current = new Set(this.tagIds.value);
    for (const name of names) {
      const id = byName.get(name.trim().toLowerCase());
      if (id != null) {
        current.add(id);
      }
    }
    this.tagIds.setValue([...current]);
    this.tagIds.markAsDirty();
  }

  onCoverRequested(imageId: number): void {
    const assign = this.assignCover();
    if (!assign) {
      this.coverError.set('Save the title and category before choosing a cover image.');
      return;
    }
    this.coverBusy.set(true);
    this.coverError.set(null);
    assign(imageId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (image) => {
          this.coverOverride.set(image);
          this.coverRemoved.set(false);
          this.coverBusy.set(false);
        },
        error: (error: unknown) => {
          this.coverBusy.set(false);
          this.coverError.set(this.failureMessage(error, 'Unable to set the cover image.'));
        },
      });
  }

  private releasePreview(): void {
    const preview = this.coverPreview();
    if (preview) {
      URL.revokeObjectURL(preview);
    }
    this.coverPreview.set(null);
  }

  private failureMessage(error: unknown, fallback: string): string {
    if (error instanceof Error && error.message) {
      return error.message;
    }
    return this.errorHandler.getMessage(error, fallback);
  }
}
