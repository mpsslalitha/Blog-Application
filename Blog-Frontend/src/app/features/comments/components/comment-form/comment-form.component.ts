import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

@Component({
  selector: 'app-comment-form',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './comment-form.component.html',
  styleUrl: './comment-form.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CommentFormComponent {
  readonly initialContent = input('');
  readonly submitLabel = input('Post comment');
  readonly submitting = input(false);
  readonly autofocus = input(false);

  readonly submitted = output<string>();
  readonly cancelled = output<void>();

  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);

  readonly form = this.fb.nonNullable.group({
    content: ['', [Validators.required, Validators.maxLength(1000)]],
  });

  readonly charCount = signal(0);

  constructor() {
    effect(() => {
      const value = this.initialContent();
      this.form.controls.content.setValue(value, { emitEvent: false });
      this.charCount.set(value.length);
    });

    this.form.controls.content.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((value) => {
        this.charCount.set(value.length);
      });
  }

  get content() {
    return this.form.controls.content;
  }

  onSubmit(): void {
    if (this.form.invalid || this.submitting()) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitted.emit(this.content.value.trim());
  }

  onCancel(): void {
    this.cancelled.emit();
  }
}
