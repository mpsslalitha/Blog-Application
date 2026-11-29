import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  OnInit,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { finalize, forkJoin, map, Observable, of, switchMap, tap, throwError } from 'rxjs';
import { HasUnsavedChanges } from '../../../../core/auth/unsaved-changes.guard';
import { Category } from '../../../../core/models/category.model';
import { PostImage } from '../../../../core/models/post-image.model';
import { Tag } from '../../../../core/models/tag.model';
import { ErrorHandlerService } from '../../../../core/services/error-handler.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { LoadingSpinnerComponent } from '../../../../shared/components/loading-spinner/loading-spinner.component';
import { CategoryService } from '../../../categories/services/category.service';
import { TagService } from '../../../tags/services/tag.service';
import { PostEditorComponent } from '../../components/post-editor/post-editor.component';
import { PostImageService } from '../../services/post-image.service';
import { PostService } from '../../services/post.service';
import { validateImageFile } from '../../utils/image-file.util';

type SavePhase = 'idle' | 'saving' | 'uploading' | 'publishing';

@Component({
  selector: 'app-create-post-page',
  standalone: true,
  imports: [RouterLink, PostEditorComponent, LoadingSpinnerComponent],
  templateUrl: './create-post.page.html',
  styleUrl: './create-post.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CreatePostPage implements OnInit, HasUnsavedChanges {
  private readonly postService = inject(PostService);
  private readonly imageService = inject(PostImageService);
  private readonly categoryService = inject(CategoryService);
  private readonly tagService = inject(TagService);
  private readonly notifications = inject(NotificationService);
  private readonly errorHandler = inject(ErrorHandlerService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  private readonly editor = viewChild(PostEditorComponent);

  readonly loadingTaxonomy = signal(true);
  readonly submitting = signal(false);
  readonly phase = signal<SavePhase>('idle');
  private readonly leaving = signal(false);
  private readonly draftId = signal<number | null>(null);
  readonly categories = signal<Category[]>([]);
  readonly tags = signal<Tag[]>([]);

  readonly draftLabel = computed(() => this.busyLabel('Save draft', 'Saving…'));
  readonly publishLabel = computed(() => {
    if (!this.submitting()) {
      return 'Publish post';
    }
    if (this.phase() === 'uploading') {
      return 'Uploading images…';
    }
    if (this.phase() === 'publishing') {
      return 'Publishing…';
    }
    return 'Saving…';
  });

  ngOnInit(): void {
    forkJoin({
      categories: this.categoryService.getAll(),
      tags: this.tagService.getAll(),
    })
      .pipe(
        finalize(() => this.loadingTaxonomy.set(false)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: ({ categories, tags }) => {
          this.categories.set(categories);
          this.tags.set(tags);
        },
        error: (error: unknown) => {
          this.notifications.error(
            this.errorHandler.getMessage(error, 'Unable to load categories and tags.')
          );
        },
      });
  }

  canDeactivate(): boolean {
    if (this.submitting() || this.leaving()) {
      return true;
    }
    return !(this.editor()?.isDirty ?? false);
  }

  readonly uploadInline = (file: File): Observable<PostImage> => this.uploadFile(file, false);

  readonly uploadCover = (file: File): Observable<PostImage> => this.uploadFile(file, true);

  readonly clearCover = (): Observable<void> => {
    const id = this.draftId();
    return id == null ? of(undefined) : this.imageService.clearCover(id);
  };

  readonly assignCover = (imageId: number): Observable<PostImage> => {
    const id = this.draftId();
    if (id == null) {
      return throwError(() => new Error('Add a title and category before choosing a cover image.'));
    }
    return this.imageService.setCover(id, imageId);
  };

  saveDraft(): void {
    this.save('draft');
  }

  publish(): void {
    this.save('publish');
  }

  private save(mode: 'draft' | 'publish'): void {
    const editor = this.editor();
    const payload = editor?.getRequestValue();
    if (!editor || !payload || this.submitting()) {
      return;
    }

    let savedPostId: number | null = this.draftId();
    this.submitting.set(true);
    this.phase.set('saving');

    const save$ = savedPostId == null
      ? this.postService.createPost(payload).pipe(tap((created) => this.draftId.set(created.id)))
      : this.postService.updatePost(savedPostId, payload);

    save$
      .pipe(
        switchMap((saved) => {
          savedPostId = saved.id;
          if (mode === 'draft') {
            return of(saved);
          }
          this.phase.set('publishing');
          return this.postService.publishPost(saved.id);
        }),
        finalize(() => {
          this.submitting.set(false);
          this.phase.set('idle');
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: (post) => {
          editor.markPristine();
          this.notifications.success(mode === 'publish' ? 'Post published.' : 'Draft saved.');
          this.leave(mode === 'publish' ? ['/posts', post.id] : ['/posts', post.id, 'edit']);
        },
        error: (error: unknown) => {
          const fallback = mode === 'publish' ? 'Unable to publish post.' : 'Unable to save draft.';
          const message = this.errorHandler.getMessage(error, fallback);
          if (savedPostId != null) {
            editor.markPristine();
            this.notifications.error(`${message} The post was saved, so you can retry from the editor.`);
            this.leave(['/posts', savedPostId, 'edit']);
            return;
          }
          this.notifications.error(message);
        },
      });
  }

  private uploadFile(file: File, asCover: boolean): Observable<PostImage> {
    const problem = validateImageFile(file);
    if (problem) {
      return throwError(() => new Error(problem));
    }
    return this.ensureDraft().pipe(
      switchMap((id) =>
        this.imageService.upload(id, file).pipe(
          switchMap((image) => (asCover ? this.imageService.setCover(id, image.imageId) : of(image)))
        )
      )
    );
  }

  private ensureDraft(): Observable<number> {
    const existing = this.draftId();
    if (existing != null) {
      return of(existing);
    }
    const editor = this.editor();
    const payload = editor?.getRequestValue();
    if (!editor || !payload) {
      return throwError(() => new Error('Add a title and category before inserting an image.'));
    }
    return this.postService.createPost(payload).pipe(
      tap((post) => {
        this.draftId.set(post.id);
        editor.markPristine();
      }),
      map((post) => post.id)
    );
  }

  private leave(commands: (string | number)[]): void {
    this.leaving.set(true);
    void this.router.navigate(commands);
  }

  private busyLabel(idle: string, saving: string): string {
    if (!this.submitting()) {
      return idle;
    }
    if (this.phase() === 'uploading') {
      return 'Uploading images…';
    }
    return saving;
  }
}
