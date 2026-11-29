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
import { RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import {
  LucideAngularModule,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  Send,
  Trash2,
} from 'lucide-angular';
import { finalize } from 'rxjs';
import { Post, PostStatus } from '../../../../core/models/post.model';
import { ErrorHandlerService } from '../../../../core/services/error-handler.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { ConfirmationDialogComponent } from '../../../../shared/components/confirmation-dialog/confirmation-dialog.component';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { ErrorStateComponent } from '../../../../shared/components/error-state/error-state.component';
import { LoadingSpinnerComponent } from '../../../../shared/components/loading-spinner/loading-spinner.component';
import { ExcerptPipe } from '../../../../shared/pipes/excerpt.pipe';
import { ImageSrcPipe } from '../../../../shared/pipes/image-src.pipe';
import { PostService } from '../../services/post.service';

type PostTab = 'ALL' | PostStatus;

@Component({
  selector: 'app-my-posts-page',
  standalone: true,
  imports: [
    DatePipe,
    RouterLink,
    LucideAngularModule,
    ExcerptPipe,
    ImageSrcPipe,
    ConfirmationDialogComponent,
    EmptyStateComponent,
    ErrorStateComponent,
    LoadingSpinnerComponent,
  ],
  templateUrl: './my-posts.page.html',
  styleUrl: './my-posts.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MyPostsPage implements OnInit {
  private readonly postService = inject(PostService);
  private readonly notifications = inject(NotificationService);
  private readonly errorHandler = inject(ErrorHandlerService);
  private readonly destroyRef = inject(DestroyRef);

  readonly loading = signal(true);
  readonly busyId = signal<number | null>(null);
  readonly errorMessage = signal<string | null>(null);
  readonly posts = signal<Post[]>([]);
  readonly activeTab = signal<PostTab>('ALL');

  readonly confirmOpen = signal(false);
  readonly pendingDeleteId = signal<number | null>(null);

  readonly editIcon = Pencil;
  readonly deleteIcon = Trash2;
  readonly publishIcon = Send;
  readonly unpublishIcon = EyeOff;
  readonly viewIcon = Eye;
  readonly plusIcon = Plus;

  readonly filteredPosts = computed(() => {
    const tab = this.activeTab();
    const items = this.posts();
    if (tab === 'ALL') {
      return items;
    }
    return items.filter((post) => post.status === tab);
  });

  readonly draftCount = computed(
    () => this.posts().filter((post) => post.status === 'DRAFT').length
  );
  readonly publishedCount = computed(
    () => this.posts().filter((post) => post.status === 'PUBLISHED').length
  );

  ngOnInit(): void {
    this.load();
  }

  setTab(tab: PostTab): void {
    this.activeTab.set(tab);
  }

  retry(): void {
    this.load();
  }

  requestDelete(postId: number): void {
    this.pendingDeleteId.set(postId);
    this.confirmOpen.set(true);
  }

  cancelDelete(): void {
    this.confirmOpen.set(false);
    this.pendingDeleteId.set(null);
  }

  confirmDelete(): void {
    const postId = this.pendingDeleteId();
    this.confirmOpen.set(false);
    this.pendingDeleteId.set(null);
    if (postId == null) {
      return;
    }

    this.busyId.set(postId);
    this.postService
      .deletePost(postId)
      .pipe(
        finalize(() => this.busyId.set(null)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: () => {
          this.posts.update((items) => items.filter((item) => item.id !== postId));
          this.notifications.success('Post deleted.');
        },
        error: (error: unknown) => {
          this.notifications.error(this.errorHandler.getMessage(error, 'Unable to delete post.'));
        },
      });
  }

  publish(postId: number): void {
    this.busyId.set(postId);
    this.postService
      .publishPost(postId)
      .pipe(
        finalize(() => this.busyId.set(null)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: (updated) => {
          this.replacePost(updated);
          this.notifications.success('Post published.');
        },
        error: (error: unknown) => {
          this.notifications.error(this.errorHandler.getMessage(error, 'Unable to publish post.'));
        },
      });
  }

  unpublish(postId: number): void {
    this.busyId.set(postId);
    this.postService
      .unpublishPost(postId)
      .pipe(
        finalize(() => this.busyId.set(null)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: (updated) => {
          this.replacePost(updated);
          this.notifications.success('Post unpublished.');
        },
        error: (error: unknown) => {
          this.notifications.error(
            this.errorHandler.getMessage(error, 'Unable to unpublish post.')
          );
        },
      });
  }

  private replacePost(updated: Post): void {
    this.posts.update((items) =>
      items.map((item) => (item.id === updated.id ? updated : item))
    );
  }

  private load(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.postService
      .getMyPosts()
      .pipe(
        finalize(() => this.loading.set(false)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: (posts) => this.posts.set(posts),
        error: (error: unknown) => {
          this.errorMessage.set(
            this.errorHandler.getMessage(error, 'Unable to load your posts.')
          );
        },
      });
  }
}
