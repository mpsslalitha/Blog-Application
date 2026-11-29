import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  OnInit,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { finalize, forkJoin, Observable, of, switchMap, throwError } from 'rxjs';
import { AuthService } from '../../../../core/auth/auth.service';
import { HasUnsavedChanges } from '../../../../core/auth/unsaved-changes.guard';
import { Category } from '../../../../core/models/category.model';
import { PostImage } from '../../../../core/models/post-image.model';
import { Post, PostRequest } from '../../../../core/models/post.model';
import { Tag } from '../../../../core/models/tag.model';
import { ErrorHandlerService } from '../../../../core/services/error-handler.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { ErrorStateComponent } from '../../../../shared/components/error-state/error-state.component';
import { LoadingSpinnerComponent } from '../../../../shared/components/loading-spinner/loading-spinner.component';
import { CategoryService } from '../../../categories/services/category.service';
import { TagService } from '../../../tags/services/tag.service';
import { PostEditorComponent } from '../../components/post-editor/post-editor.component';
import { PostImageService } from '../../services/post-image.service';
import { PostService } from '../../services/post.service';
import { contentWithLegacyImages } from '../../utils/article-content.util';
import { validateImageFile } from '../../utils/image-file.util';

type SavePhase = 'idle' | 'saving' | 'uploading' | 'publishing';

@Component({
  selector: 'app-edit-post-page',
  standalone: true,
  imports: [
    RouterLink,
    PostEditorComponent,
    LoadingSpinnerComponent,
    ErrorStateComponent,
  ],
  templateUrl: './edit-post.page.html',
  styleUrl: './edit-post.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EditPostPage implements OnInit, HasUnsavedChanges {
  readonly id = input.required<string>();

  private readonly postService = inject(PostService);
  private readonly imageService = inject(PostImageService);
  private readonly categoryService = inject(CategoryService);
  private readonly tagService = inject(TagService);
  private readonly authService = inject(AuthService);
  private readonly notifications = inject(NotificationService);
  private readonly errorHandler = inject(ErrorHandlerService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  private readonly editor = viewChild(PostEditorComponent);

  readonly loading = signal(true);
  readonly submitting = signal(false);
  readonly phase = signal<SavePhase>('idle');
  private readonly leaving = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly post = signal<Post | null>(null);
  readonly categories = signal<Category[]>([]);
  readonly tags = signal<Tag[]>([]);
  readonly initialValue = signal<Partial<PostRequest> | null>(null);

  readonly isDraft = computed(() => this.post()?.status === 'DRAFT');
  readonly saveLabel = computed(() => {
    if (!this.submitting()) {
      return 'Save changes';
    }
    if (this.phase() === 'uploading') {
      return 'Uploading images…';
    }
    return 'Saving…';
  });
  readonly publishLabel = computed(() => {
    if (!this.submitting()) {
      return 'Publish';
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
    this.load();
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
    const post = this.post();
    return post ? this.imageService.clearCover(post.id) : of(undefined);
  };

  readonly assignCover = (imageId: number): Observable<PostImage> => {
    const post = this.post();
    if (!post) {
      return throwError(() => new Error('Post is still loading.'));
    }
    return this.imageService.setCover(post.id, imageId);
  };

  retry(): void {
    this.load();
  }

  save(): void {
    this.persist(false);
  }

  publish(): void {
    this.persist(true);
  }

  unpublish(): void {
    const post = this.post();
    if (!post) {
      return;
    }

    this.submitting.set(true);
    this.postService
      .unpublishPost(post.id)
      .pipe(
        finalize(() => this.submitting.set(false)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: (updated) => {
          this.post.set(updated);
          this.notifications.success('Post unpublished.');
        },
        error: (error: unknown) => {
          this.notifications.error(
            this.errorHandler.getMessage(error, 'Unable to unpublish post.')
          );
        },
      });
  }

  private persist(publish: boolean): void {
    const editor = this.editor();
    const post = this.post();
    if (!editor || !post || this.submitting()) {
      return;
    }

    const payload = editor.getRequestValue();
    if (!payload) {
      return;
    }

    this.submitting.set(true);
    this.phase.set('saving');

    this.postService
      .updatePost(post.id, payload)
      .pipe(
        switchMap((updated) => {
          if (!publish || updated.status === 'PUBLISHED') {
            return of(updated);
          }
          this.phase.set('publishing');
          return this.postService.publishPost(updated.id);
        }),
        finalize(() => {
          this.submitting.set(false);
          this.phase.set('idle');
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: (updated) => {
          this.post.set(updated);
          editor.markPristine();
          if (publish) {
            this.notifications.success('Post published.');
            this.leaving.set(true);
            void this.router.navigate(['/posts', updated.id]);
            return;
          }
          this.notifications.success('Post updated.');
        },
        error: (error: unknown) => {
          const fallback = publish ? 'Unable to publish post.' : 'Unable to update post.';
          this.notifications.error(this.errorHandler.getMessage(error, fallback));
        },
      });
  }

  private load(): void {
    const postId = Number(this.id());
    if (!Number.isFinite(postId) || postId <= 0) {
      this.errorMessage.set('Invalid post id.');
      this.loading.set(false);
      return;
    }

    this.loading.set(true);
    this.errorMessage.set(null);

    forkJoin({
      post: this.postService.getPostById(postId),
      categories: this.categoryService.getAll(),
      tags: this.tagService.getAll(),
    })
      .pipe(
        finalize(() => this.loading.set(false)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: ({ post, categories, tags }) => {
          const userId = this.authService.user()?.userId;
          if (userId == null || post.authorId !== userId) {
            this.errorMessage.set("You don't have permission to edit this post.");
            this.post.set(null);
            return;
          }

          this.post.set(post);
          this.categories.set(categories);
          this.tags.set(tags);
          this.initialValue.set({
            title: post.title,
            content: contentWithLegacyImages(post.content, post.images),
            categoryId: post.categoryId ?? undefined,
            tagIds: post.tags.map((tag) => tag.id),
          });
        },
        error: (error: unknown) => {
          this.errorMessage.set(
            this.errorHandler.getMessage(error, 'Unable to load this post for editing.')
          );
          this.post.set(null);
        },
      });
  }

  private uploadFile(file: File, asCover: boolean): Observable<PostImage> {
    const post = this.post();
    if (!post) {
      return throwError(() => new Error('Post is still loading.'));
    }
    const problem = validateImageFile(file);
    if (problem) {
      return throwError(() => new Error(problem));
    }
    return this.imageService.upload(post.id, file).pipe(
      switchMap((image) => (asCover ? this.imageService.setCover(post.id, image.imageId) : of(image)))
    );
  }
}
