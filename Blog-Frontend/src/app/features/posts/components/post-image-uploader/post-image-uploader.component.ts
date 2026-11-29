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
import { LucideAngularModule, ImagePlus, Trash2, Upload, X } from 'lucide-angular';
import { EMPTY, Observable, catchError, combineLatest, filter, finalize, map, of, switchMap, tap } from 'rxjs';
import {
  EMPTY_IMAGE_BATCH,
  ImageUploadBatch,
  ImageUploadEvent,
  PostImage,
} from '../../../../core/models/post-image.model';
import { ErrorHandlerService } from '../../../../core/services/error-handler.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { ConfirmationDialogComponent } from '../../../../shared/components/confirmation-dialog/confirmation-dialog.component';
import { LoadingSpinnerComponent } from '../../../../shared/components/loading-spinner/loading-spinner.component';
import { PostImageService } from '../../services/post-image.service';
import { formatFileSize, resolveImageSrc, validateImageFile } from '../../utils/image-file.util';

interface PendingImage {
  id: string;
  file: File;
  previewUrl: string;
}

@Component({
  selector: 'app-post-image-uploader',
  standalone: true,
  imports: [LucideAngularModule, ConfirmationDialogComponent, LoadingSpinnerComponent],
  templateUrl: './post-image-uploader.component.html',
  styleUrl: './post-image-uploader.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PostImageUploaderComponent {
  /** Null while the post has not been created yet. Selected files stay local until save. */
  readonly postId = input<number | null>(null);
  readonly disabled = input(false);

  private readonly imageService = inject(PostImageService);
  private readonly errorHandler = inject(ErrorHandlerService);
  private readonly notifications = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);

  readonly existing = signal<PostImage[]>([]);
  readonly pending = signal<PendingImage[]>([]);
  readonly errors = signal<string[]>([]);
  readonly loadError = signal<string | null>(null);
  readonly loadingExisting = signal(false);
  readonly uploading = signal(false);
  readonly deletingId = signal<number | null>(null);
  readonly dragging = signal(false);
  readonly confirmOpen = signal(false);
  readonly progress = signal<{ completed: number; total: number } | null>(null);
  private readonly pendingDelete = signal<PostImage | null>(null);
  private readonly brokenIds = signal<ReadonlySet<number>>(new Set());
  private readonly reloadTick = signal(0);

  readonly addIcon = ImagePlus;
  readonly uploadIcon = Upload;
  readonly removeIcon = X;
  readonly deleteIcon = Trash2;
  readonly formatSize = formatFileSize;

  readonly hasPending = computed(() => this.pending().length > 0);
  readonly interactionLocked = computed(
    () =>
      this.disabled() || this.uploading() || this.loadingExisting() || this.deletingId() != null
  );
  readonly uploadLabel = computed(() => {
    const count = this.pending().length;
    return `Upload ${count} ${count === 1 ? 'image' : 'images'}`;
  });
  readonly progressLabel = computed(() => {
    const progress = this.progress();
    if (!progress || progress.total === 0) {
      return 'Uploading images…';
    }
    const current =
      progress.completed >= progress.total
        ? progress.total
        : progress.completed + 1;
    return `Uploading ${current} of ${progress.total}…`;
  });
  readonly pendingHint = computed(() => {
    if (!this.pending().length) {
      return '';
    }
    return this.postId() == null
      ? 'These previews upload when you save the post.'
      : 'Upload now, or they will go up the next time you save.';
  });
  readonly confirmMessage = computed(() => {
    const image = this.pendingDelete();
    return image
      ? `“${image.fileName}” will be permanently removed from this post.`
      : 'This image will be permanently removed from this post.';
  });

  constructor() {
    combineLatest([toObservable(this.postId), toObservable(this.reloadTick)])
      .pipe(
        switchMap(([postId]) => {
          this.loadError.set(null);
          if (postId == null) {
            this.existing.set([]);
            this.loadingExisting.set(false);
            return EMPTY;
          }

          this.loadingExisting.set(true);
          return this.imageService.list(postId).pipe(
            catchError((error: unknown) => {
              this.loadError.set(this.errorHandler.getMessage(error, 'Unable to load images.'));
              return of([] as PostImage[]);
            }),
            finalize(() => this.loadingExisting.set(false))
          );
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((images) => this.existing.set(images));

    this.destroyRef.onDestroy(() => this.revoke(this.pending()));
  }

  reload(): void {
    this.reloadTick.update((value) => value + 1);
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

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.dragging.set(!this.interactionLocked());
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    const next = event.relatedTarget;
    if (next instanceof Node && event.currentTarget instanceof Node && event.currentTarget.contains(next)) {
      return;
    }
    this.dragging.set(false);
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.dragging.set(false);
    this.addFiles(event.dataTransfer?.files ?? null);
  }

  onPick(event: Event): void {
    const input = event.target;
    if (!(input instanceof HTMLInputElement)) {
      return;
    }
    this.addFiles(input.files);
    input.value = '';
  }

  addFiles(fileList: FileList | File[] | null): void {
    if (!fileList || this.interactionLocked()) {
      return;
    }

    const incoming = Array.from(fileList);
    if (!incoming.length) {
      return;
    }

    const known = new Set(this.pending().map((item) => this.fileKey(item.file)));
    const accepted: PendingImage[] = [];
    const problems: string[] = [];

    for (const file of incoming) {
      const reason = validateImageFile(file);
      if (reason) {
        problems.push(`${file.name}: ${reason}`);
        continue;
      }
      const key = this.fileKey(file);
      if (known.has(key)) {
        continue;
      }
      known.add(key);
      accepted.push({
        id: crypto.randomUUID(),
        file,
        previewUrl: URL.createObjectURL(file),
      });
    }

    if (accepted.length) {
      this.pending.update((current) => [...current, ...accepted]);
    }
    this.errors.set(problems);
  }

  removePending(id: string): void {
    if (this.uploading()) {
      return;
    }
    const item = this.pending().find((entry) => entry.id === id);
    if (!item) {
      return;
    }
    this.pending.update((current) => current.filter((entry) => entry.id !== id));
    this.revoke([item]);
  }

  clearPending(): void {
    if (this.uploading()) {
      return;
    }
    this.revoke(this.pending());
    this.pending.set([]);
  }

  startUpload(): void {
    if (this.interactionLocked() || this.postId() == null) {
      return;
    }

    this.uploadPending()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (batch) => this.notifyBatch(batch),
        error: (error: unknown) => {
          this.errors.set([this.errorHandler.getMessage(error, 'Unable to upload images.')]);
        },
      });
  }

  uploadPending(postId?: number): Observable<ImageUploadBatch> {
    const id = postId ?? this.postId();
    const items = this.pending();
    if (id == null || items.length === 0 || this.uploading()) {
      return of(EMPTY_IMAGE_BATCH);
    }

    this.uploading.set(true);
    this.errors.set([]);
    this.progress.set({ completed: 0, total: items.length });

    return this.imageService.uploadAll(id, items.map((item) => item.file)).pipe(
      tap((event) => this.onUploadEvent(items, event)),
      filter((event): event is Extract<ImageUploadEvent, { type: 'done' }> => event.type === 'done'),
      map((event) => event.batch),
      finalize(() => {
        this.uploading.set(false);
        this.progress.set(null);
      })
    );
  }

  requestDelete(image: PostImage): void {
    if (this.interactionLocked()) {
      return;
    }
    this.pendingDelete.set(image);
    this.confirmOpen.set(true);
  }

  cancelDelete(): void {
    this.confirmOpen.set(false);
    this.pendingDelete.set(null);
  }

  confirmDelete(): void {
    const image = this.pendingDelete();
    const postId = this.postId();
    this.confirmOpen.set(false);
    this.pendingDelete.set(null);
    if (!image || postId == null) {
      return;
    }

    this.deletingId.set(image.imageId);
    this.imageService
      .deleteImage(postId, image.imageId)
      .pipe(
        finalize(() => this.deletingId.set(null)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: () => {
          this.existing.update((current) => current.filter((item) => item.imageId !== image.imageId));
          this.notifications.success('Image removed.');
        },
        error: (error: unknown) => {
          this.errors.set([this.errorHandler.getMessage(error, 'Unable to delete image.')]);
        },
      });
  }

  private onUploadEvent(items: PendingImage[], event: ImageUploadEvent): void {
    if (event.type === 'progress') {
      this.progress.set({ completed: event.completed, total: event.total });
      return;
    }
    this.applyBatch(items, event.batch);
  }

  private applyBatch(items: PendingImage[], batch: ImageUploadBatch): void {
    const failed = new Set(batch.failures.map((failure) => failure.file));
    const kept: PendingImage[] = [];
    const removed: PendingImage[] = [];

    for (const item of items) {
      if (failed.has(item.file)) {
        kept.push(item);
      } else {
        removed.push(item);
      }
    }

    this.pending.set(kept);
    queueMicrotask(() => this.revoke(removed));

    if (batch.uploaded.length) {
      this.existing.update((current) => {
        const ids = new Set(current.map((image) => image.imageId));
        return [...current, ...batch.uploaded.filter((image) => !ids.has(image.imageId))];
      });
    }

    this.errors.set(batch.failures.map((failure) => `${failure.file.name}: ${failure.message}`));
  }

  private notifyBatch(batch: ImageUploadBatch): void {
    if (batch.uploaded.length && batch.failures.length === 0) {
      const count = batch.uploaded.length;
      this.notifications.success(count === 1 ? 'Image uploaded.' : `${count} images uploaded.`);
    }
  }

  private fileKey(file: File): string {
    return `${file.name}:${file.size}:${file.lastModified}`;
  }

  private revoke(items: PendingImage[]): void {
    for (const item of items) {
      URL.revokeObjectURL(item.previewUrl);
    }
  }
}
