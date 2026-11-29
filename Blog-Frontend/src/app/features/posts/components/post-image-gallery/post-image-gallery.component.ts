import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  HostListener,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ChevronLeft, ChevronRight, LucideAngularModule, Trash2, X } from 'lucide-angular';
import { finalize } from 'rxjs';
import { PostImage } from '../../../../core/models/post-image.model';
import { ErrorHandlerService } from '../../../../core/services/error-handler.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { ConfirmationDialogComponent } from '../../../../shared/components/confirmation-dialog/confirmation-dialog.component';
import { PostImageService } from '../../services/post-image.service';
import { formatFileSize, resolveImageSrc } from '../../utils/image-file.util';

@Component({
  selector: 'app-post-image-gallery',
  standalone: true,
  imports: [LucideAngularModule, ConfirmationDialogComponent],
  templateUrl: './post-image-gallery.component.html',
  styleUrl: './post-image-gallery.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.is-shown]': 'shown()',
  },
})
export class PostImageGalleryComponent {
  readonly postId = input.required<number>();
  readonly images = input<PostImage[]>([]);
  readonly canDelete = input(false);
  readonly loadError = input<string | null>(null);

  readonly retry = output<void>();

  private readonly imageService = inject(PostImageService);
  private readonly errorHandler = inject(ErrorHandlerService);
  private readonly notifications = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly hiddenIds = signal<ReadonlySet<number>>(new Set());
  readonly viewerIndex = signal<number | null>(null);
  readonly deletingId = signal<number | null>(null);
  readonly actionError = signal<string | null>(null);
  readonly confirmOpen = signal(false);
  readonly brokenIds = signal<ReadonlySet<number>>(new Set());
  private readonly pendingDelete = signal<PostImage | null>(null);

  readonly closeIcon = X;
  readonly deleteIcon = Trash2;
  readonly previousIcon = ChevronLeft;
  readonly nextIcon = ChevronRight;
  readonly formatSize = formatFileSize;

  private readonly closeButton = viewChild<ElementRef<HTMLButtonElement>>('closeButton');

  readonly items = computed(() =>
    this.images().filter((image) => !this.hiddenIds().has(image.imageId))
  );

  readonly shown = computed(
    () =>
      !!this.loadError() ||
      this.items().length > 0 ||
      this.viewerIndex() != null ||
      this.confirmOpen()
  );

  readonly active = computed(() => {
    const index = this.viewerIndex();
    if (index == null) {
      return null;
    }
    return this.items()[index] ?? null;
  });

  readonly confirmMessage = computed(() => {
    const image = this.pendingDelete();
    return image
      ? `“${image.fileName}” will be permanently removed from this post.`
      : 'This image will be permanently removed from this post.';
  });

  constructor() {
    effect(() => {
      const index = this.viewerIndex();
      if (index != null && index >= this.items().length) {
        this.viewerIndex.set(null);
      }
    });

    effect(() => {
      document.body.style.overflow = this.viewerIndex() == null ? '' : 'hidden';
      if (this.viewerIndex() != null) {
        queueMicrotask(() => this.closeButton()?.nativeElement.focus());
      }
    });

    this.destroyRef.onDestroy(() => {
      document.body.style.overflow = '';
    });
  }

  imageSrc(image: PostImage): string {
    return resolveImageSrc(image.imageUrl);
  }

  isBroken(imageId: number): boolean {
    return this.brokenIds().has(imageId);
  }

  markBroken(imageId: number): void {
    this.brokenIds.update((current) => {
      if (current.has(imageId)) {
        return current;
      }
      const next = new Set(current);
      next.add(imageId);
      return next;
    });
  }

  open(index: number): void {
    this.viewerIndex.set(index);
  }

  closeViewer(): void {
    this.viewerIndex.set(null);
  }

  step(delta: number): void {
    const count = this.items().length;
    const index = this.viewerIndex();
    if (!count || index == null) {
      return;
    }
    this.viewerIndex.set((index + delta + count) % count);
  }

  requestDelete(image: PostImage): void {
    if (!this.canDelete() || this.deletingId() != null) {
      return;
    }
    this.closeViewer();
    this.pendingDelete.set(image);
    this.confirmOpen.set(true);
  }

  cancelDelete(): void {
    this.confirmOpen.set(false);
    this.pendingDelete.set(null);
  }

  confirmDelete(): void {
    const image = this.pendingDelete();
    this.confirmOpen.set(false);
    this.pendingDelete.set(null);
    if (!image || !this.canDelete()) {
      return;
    }

    this.actionError.set(null);
    this.deletingId.set(image.imageId);
    this.imageService
      .deleteImage(this.postId(), image.imageId)
      .pipe(
        finalize(() => this.deletingId.set(null)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: () => {
          this.hiddenIds.update((current) => {
            const next = new Set(current);
            next.add(image.imageId);
            return next;
          });
          this.notifications.success('Image removed.');
        },
        error: (error: unknown) => {
          this.actionError.set(this.errorHandler.getMessage(error, 'Unable to delete image.'));
        },
      });
  }

  @HostListener('document:keydown', ['$event'])
  onKeydown(event: KeyboardEvent): void {
    if (this.viewerIndex() == null || this.confirmOpen()) {
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      this.closeViewer();
    } else if (event.key === 'ArrowRight') {
      this.step(1);
    } else if (event.key === 'ArrowLeft') {
      this.step(-1);
    }
  }
}
