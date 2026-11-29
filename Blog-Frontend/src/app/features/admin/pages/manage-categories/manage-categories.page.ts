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
import { Category } from '../../../../core/models/category.model';
import { ErrorHandlerService } from '../../../../core/services/error-handler.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { ConfirmationDialogComponent } from '../../../../shared/components/confirmation-dialog/confirmation-dialog.component';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { ErrorStateComponent } from '../../../../shared/components/error-state/error-state.component';
import { LoadingSpinnerComponent } from '../../../../shared/components/loading-spinner/loading-spinner.component';
import { CategoryService } from '../../../categories/services/category.service';
import { toSlug } from '../../utils/slug.util';

@Component({
  selector: 'app-manage-categories-page',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    LucideAngularModule,
    ConfirmationDialogComponent,
    EmptyStateComponent,
    ErrorStateComponent,
    LoadingSpinnerComponent,
  ],
  templateUrl: './manage-categories.page.html',
  styleUrl: './manage-categories.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ManageCategoriesPage implements OnInit {
  private readonly categoryService = inject(CategoryService);
  private readonly notifications = inject(NotificationService);
  private readonly errorHandler = inject(ErrorHandlerService);
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);

  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly categories = signal<Category[]>([]);
  readonly editingId = signal<number | null>(null);
  readonly confirmOpen = signal(false);
  readonly pendingDeleteId = signal<number | null>(null);
  readonly slugManual = signal(false);

  readonly plusIcon = Plus;
  readonly editIcon = Pencil;
  readonly deleteIcon = Trash2;

  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(100)]],
    slug: ['', [Validators.required, Validators.maxLength(120)]],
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

  startEdit(category: Category): void {
    this.editingId.set(category.id);
    this.slugManual.set(true);
    this.form.setValue({ name: category.name, slug: category.slug });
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
        ? this.categoryService.create(payload)
        : this.categoryService.update(editingId, payload);

    request$
      .pipe(
        finalize(() => this.saving.set(false)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: (saved) => {
          if (editingId == null) {
            this.categories.update((items) => [...items, saved]);
            this.notifications.success('Category created.');
          } else {
            this.categories.update((items) =>
              items.map((item) => (item.id === saved.id ? saved : item))
            );
            this.notifications.success('Category updated.');
          }
          this.startCreate();
        },
        error: (error: unknown) => {
          this.notifications.error(
            this.errorHandler.getMessage(error, 'Unable to save category.')
          );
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
    this.categoryService
      .delete(id)
      .pipe(
        finalize(() => this.saving.set(false)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: () => {
          this.categories.update((items) => items.filter((item) => item.id !== id));
          if (this.editingId() === id) {
            this.startCreate();
          }
          this.notifications.success('Category deleted.');
        },
        error: (error: unknown) => {
          this.notifications.error(
            this.errorHandler.getMessage(error, 'Unable to delete category.')
          );
        },
      });
  }

  retry(): void {
    this.load();
  }

  private load(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.categoryService
      .getAll()
      .pipe(
        finalize(() => this.loading.set(false)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: (categories) => this.categories.set(categories),
        error: (error: unknown) => {
          this.errorMessage.set(
            this.errorHandler.getMessage(error, 'Unable to load categories.')
          );
        },
      });
  }
}
