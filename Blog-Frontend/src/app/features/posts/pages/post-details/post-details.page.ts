import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import {
  LucideAngularModule,
  ArrowLeft,
  EyeOff,
  Pencil,
  Send,
  Trash2,
} from 'lucide-angular';
import {
  catchError,
  EMPTY,
  filter,
  finalize,
  forkJoin,
  map,
  of,
  switchMap,
} from 'rxjs';
import { AuthService } from '../../../../core/auth/auth.service';
import { Comment } from '../../../../core/models/comment.model';
import { Post } from '../../../../core/models/post.model';
import { ErrorHandlerService } from '../../../../core/services/error-handler.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { CommentFormComponent } from '../../../comments/components/comment-form/comment-form.component';
import { CommentListComponent } from '../../../comments/components/comment-list/comment-list.component';
import { CommentService } from '../../../comments/services/comment.service';
import { ConfirmationDialogComponent } from '../../../../shared/components/confirmation-dialog/confirmation-dialog.component';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { ErrorStateComponent } from '../../../../shared/components/error-state/error-state.component';
import { LoadingSpinnerComponent } from '../../../../shared/components/loading-spinner/loading-spinner.component';
import { ReadingTimePipe } from '../../../../shared/pipes/reading-time.pipe';
import { PostService } from '../../services/post.service';
import { ArticleBodyComponent } from '../../components/article-body/article-body.component';
import { ImageSrcPipe } from '../../../../shared/pipes/image-src.pipe';

type ConfirmAction = 'delete-post' | 'delete-comment' | null;

@Component({
  selector: 'app-post-details-page',
  standalone: true,
  imports: [
    DatePipe,
    RouterLink,
    LucideAngularModule,
    ReadingTimePipe,
    CommentFormComponent,
    CommentListComponent,
    ConfirmationDialogComponent,
    EmptyStateComponent,
    ErrorStateComponent,
    LoadingSpinnerComponent,
    ArticleBodyComponent,
    ImageSrcPipe,
  ],
  templateUrl: './post-details.page.html',
  styleUrl: './post-details.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PostDetailsPage {
  /** Bound from route param `:id` via withComponentInputBinding. */
  readonly id = input.required<string>();

  private readonly postService = inject(PostService);
  private readonly commentService = inject(CommentService);
  private readonly authService = inject(AuthService);
  private readonly notifications = inject(NotificationService);
  private readonly errorHandler = inject(ErrorHandlerService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly loading = signal(true);
  readonly commenting = signal(false);
  readonly actionBusy = signal(false);
  readonly busyCommentId = signal<number | null>(null);
  readonly errorMessage = signal<string | null>(null);
  readonly post = signal<Post | null>(null);
  readonly comments = signal<Comment[]>([]);

  readonly confirmOpen = signal(false);
  readonly confirmAction = signal<ConfirmAction>(null);
  readonly pendingCommentId = signal<number | null>(null);

  readonly backIcon = ArrowLeft;
  readonly editIcon = Pencil;
  readonly deleteIcon = Trash2;
  readonly publishIcon = Send;
  readonly unpublishIcon = EyeOff;

  readonly isAuthenticated = this.authService.isAuthenticated;
  readonly currentUserId = computed(() => this.authService.user()?.userId ?? null);
  readonly isOwner = computed(() => {
    const post = this.post();
    const userId = this.currentUserId();
    return !!post && userId != null && post.authorId === userId;
  });

  readonly confirmTitle = computed(() =>
    this.confirmAction() === 'delete-comment' ? 'Delete comment?' : 'Delete post?'
  );
  readonly confirmMessage = computed(() =>
    this.confirmAction() === 'delete-comment'
      ? 'This comment will be permanently removed.'
      : 'This post will be permanently deleted. This cannot be undone.'
  );

  constructor() {
    toObservable(this.id)
      .pipe(
        map((rawId) => Number(rawId)),
        filter((postId) => {
          if (!Number.isFinite(postId) || postId <= 0) {
            this.errorMessage.set('Invalid post id.');
            this.post.set(null);
            this.comments.set([]);
            this.loading.set(false);
            return false;
          }
          return true;
        }),
        switchMap((postId) => {
          this.loading.set(true);
          this.errorMessage.set(null);

          return this.postService.getPostById(postId).pipe(
            switchMap((post) =>
              forkJoin({
                post: of(post),
                comments: this.commentService.getByPost(postId).pipe(catchError(() => of([]))),
              })
            ),
            catchError((error: unknown) => {
              this.errorMessage.set(
                this.errorHandler.getMessage(error, 'The requested post could not be found.')
              );
              this.post.set(null);
              this.comments.set([]);
              this.loading.set(false);
              return EMPTY;
            })
          );
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(({ post, comments }) => {
        this.post.set(post);
        this.comments.set(comments);
        this.loading.set(false);
      });
  }

  retry(): void {
    const postId = Number(this.id());
    if (!Number.isFinite(postId) || postId <= 0) {
      return;
    }

    this.loading.set(true);
    this.errorMessage.set(null);

    this.postService
      .getPostById(postId)
      .pipe(
        switchMap((post) =>
          forkJoin({
            post: of(post),
            comments: this.commentService.getByPost(postId).pipe(catchError(() => of([]))),
          })
        ),
        catchError((error: unknown) => {
          this.errorMessage.set(
            this.errorHandler.getMessage(error, 'The requested post could not be found.')
          );
          this.post.set(null);
          this.comments.set([]);
          this.loading.set(false);
          return EMPTY;
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(({ post, comments }) => {
        this.post.set(post);
        this.comments.set(comments);
        this.loading.set(false);
      });
  }

  addComment(content: string): void {
    const post = this.post();
    if (!post || !this.isAuthenticated()) {
      return;
    }

    this.commenting.set(true);
    this.commentService
      .add(post.id, { content })
      .pipe(
        finalize(() => this.commenting.set(false)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: (comment) => {
          this.comments.update((items) => [comment, ...items]);
          this.notifications.success('Comment posted.');
        },
        error: (error: unknown) => {
          this.notifications.error(this.errorHandler.getMessage(error, 'Unable to post comment.'));
        },
      });
  }

  editComment(event: { commentId: number; content: string }): void {
    this.busyCommentId.set(event.commentId);
    this.commentService
      .update(event.commentId, { content: event.content })
      .pipe(
        finalize(() => this.busyCommentId.set(null)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: (updated) => {
          this.comments.update((items) =>
            items.map((item) => (item.commentId === updated.commentId ? updated : item))
          );
          this.notifications.success('Comment updated.');
        },
        error: (error: unknown) => {
          this.notifications.error(
            this.errorHandler.getMessage(error, 'Unable to update comment.')
          );
        },
      });
  }

  requestDeleteComment(commentId: number): void {
    this.confirmAction.set('delete-comment');
    this.pendingCommentId.set(commentId);
    this.confirmOpen.set(true);
  }

  requestDeletePost(): void {
    if (!this.isOwner()) {
      return;
    }
    this.confirmAction.set('delete-post');
    this.pendingCommentId.set(null);
    this.confirmOpen.set(true);
  }

  cancelConfirm(): void {
    this.confirmOpen.set(false);
    this.confirmAction.set(null);
    this.pendingCommentId.set(null);
  }

  confirmDestructive(): void {
    const action = this.confirmAction();
    this.confirmOpen.set(false);

    if (action === 'delete-comment') {
      const commentId = this.pendingCommentId();
      this.pendingCommentId.set(null);
      this.confirmAction.set(null);
      if (commentId != null) {
        this.deleteComment(commentId);
      }
      return;
    }

    if (action === 'delete-post') {
      this.confirmAction.set(null);
      this.deletePost();
    }
  }

  publish(): void {
    const post = this.post();
    if (!post || !this.isOwner()) {
      return;
    }

    this.actionBusy.set(true);
    this.postService
      .publishPost(post.id)
      .pipe(
        finalize(() => this.actionBusy.set(false)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: (updated) => {
          this.post.set(updated);
          this.notifications.success('Post published.');
        },
        error: (error: unknown) => {
          this.notifications.error(this.errorHandler.getMessage(error, 'Unable to publish post.'));
        },
      });
  }

  unpublish(): void {
    const post = this.post();
    if (!post || !this.isOwner()) {
      return;
    }

    this.actionBusy.set(true);
    this.postService
      .unpublishPost(post.id)
      .pipe(
        finalize(() => this.actionBusy.set(false)),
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

  private deleteComment(commentId: number): void {
    this.busyCommentId.set(commentId);
    this.commentService
      .delete(commentId)
      .pipe(
        finalize(() => this.busyCommentId.set(null)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: () => {
          this.comments.update((items) => items.filter((item) => item.commentId !== commentId));
          this.notifications.success('Comment deleted.');
        },
        error: (error: unknown) => {
          this.notifications.error(
            this.errorHandler.getMessage(error, 'Unable to delete comment.')
          );
        },
      });
  }

  private deletePost(): void {
    const post = this.post();
    if (!post || !this.isOwner()) {
      return;
    }

    this.actionBusy.set(true);
    this.postService
      .deletePost(post.id)
      .pipe(
        finalize(() => this.actionBusy.set(false)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: () => {
          this.notifications.success('Post deleted.');
          void this.router.navigate(['/posts/mine']);
        },
        error: (error: unknown) => {
          this.notifications.error(this.errorHandler.getMessage(error, 'Unable to delete post.'));
        },
      });
  }
}
