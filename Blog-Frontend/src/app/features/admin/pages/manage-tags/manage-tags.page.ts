import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { LucideAngularModule, Pencil, Plus, Trash2 } from 'lucide-angular';
import { finalize } from 'rxjs';
import { Tag } from '../../../../core/models/tag.model';
import { ErrorHandlerService } from '../../../../core/services/error-handler.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { ConfirmationDialogComponent } from '../../../../shared/components/confirmation-dialog/confirmation-dialog.component';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { ErrorStateComponent } from '../../../../shared/components/error-state/error-state.component';
import { LoadingSpinnerComponent } from '../../../../shared/components/loading-spinner/loading-spinner.component';
import { TagService } from '../../../tags/services/tag.service';
import { toSlug } from '../../utils/slug.util';

@Component({
  selector: 'app-manage-tags-page',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    LucideAngularModule,
    ConfirmationDialogComponent,
    EmptyStateComponent,
    ErrorStateComponent,
    LoadingSpinnerComponent,
  ],
  templateUrl: './manage-tags.page.html',
  styleUrl: './manage-tags.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ManageTagsPage implements OnInit {
  private readonly tagService = inject(TagService);
  private readonly notifications = inject(NotificationService);
  private readonly errorHandler = inject(ErrorHandlerService);
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);

  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly tags = signal<Tag[]>([]);
  readonly editingId = signal<number | null>(null);
  readonly confirmOpen = signal(false);
  readonly pendingDeleteId = signal<number | null>(null);
  readonly slugManual = signal(false);

  readonly plusIcon = Plus;
  readonly editIcon = Pencil;
  readonly deleteIcon = Trash2;

  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(50)]],
    slug: ['', [Validators.required, Validators.maxLength(60)]],
  });

  ngOnInit(): void {
    this.load();

    this.form.controls.name.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((name) => {
        if (!this.slugManual() && this.editingId() == null) {
          this.form.controls.slug.setValue(toSlug(name), { emitEvent: false });
        }
      });
  }

  get name() {
    return this.form.controls.name;
  }

  get slug() {
    return this.form.controls.slug;
  }

  onSlugInput(): void {
    this.slugManual.set(true);
  }

  startCreate(): void {
    this.editingId.set(null);
    this.slugManual.set(false);
    this.form.reset({ name: '', slug: '' });
  }

  startEdit(tag: Tag): void {
    this.editingId.set(tag.id);
    this.slugManual.set(true);
    this.form.setValue({ name: tag.name, slug: tag.slug });
  }

  cancelEdit(): void {
    this.startCreate();
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const payload = {
      name: this.name.value.trim(),
      slug: toSlug(this.slug.value),
    };

    this.saving.set(true);
    const editingId = this.editingId();
    const request$ =
      editingId == null
        ? this.tagService.create(payload)
        : this.tagService.update(editingId, payload);

    request$
      .pipe(
        finalize(() => this.saving.set(false)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: (saved) => {
          if (editingId == null) {
            this.tags.update((items) => [...items, saved]);
            this.notifications.success('Tag created.');
          } else {
            this.tags.update((items) =>
              items.map((item) => (item.id === saved.id ? saved : item))
            );
            this.notifications.success('Tag updated.');
          }
          this.startCreate();
        },
        error: (error: unknown) => {
          this.notifications.error(this.errorHandler.getMessage(error, 'Unable to save tag.'));
        },
      });
  }

  requestDelete(id: number): void {
    this.pendingDeleteId.set(id);
    this.confirmOpen.set(true);
  }

  cancelDelete(): void {
    this.confirmOpen.set(false);
    this.pendingDeleteId.set(null);
  }

  confirmDelete(): void {
    const id = this.pendingDeleteId();
    this.confirmOpen.set(false);
    this.pendingDeleteId.set(null);
    if (id == null) {
      return;
    }

    this.saving.set(true);
    this.tagService
      .delete(id)
      .pipe(
        finalize(() => this.saving.set(false)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: () => {
          this.tags.update((items) => items.filter((item) => item.id !== id));
          if (this.editingId() === id) {
            this.startCreate();
          }
          this.notifications.success('Tag deleted.');
        },
        error: (error: unknown) => {
          this.notifications.error(this.errorHandler.getMessage(error, 'Unable to delete tag.'));
        },
      });
  }

  retry(): void {
    this.load();
  }

  private load(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.tagService
      .getAll()
      .pipe(
        finalize(() => this.loading.set(false)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: (tags) => this.tags.set(tags),
        error: (error: unknown) => {
          this.errorMessage.set(this.errorHandler.getMessage(error, 'Unable to load tags.'));
        },
      });
  }
}
