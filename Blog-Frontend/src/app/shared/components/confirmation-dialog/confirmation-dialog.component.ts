import {
  ChangeDetectionStrategy,
  Component,
  effect,
  ElementRef,
  HostListener,
  input,
  output,
  viewChild,
} from '@angular/core';

@Component({
  selector: 'app-confirmation-dialog',
  standalone: true,
  template: `
    @if (open()) {
      <div class="backdrop" role="presentation" (click)="cancel.emit()">
        <div
          #dialogPanel
          class="dialog surface-card"
          role="alertdialog"
          aria-modal="true"
          tabindex="-1"
          [attr.aria-labelledby]="titleId"
          [attr.aria-describedby]="descId"
          (click)="$event.stopPropagation()"
        >
          <h2 [id]="titleId">{{ title() }}</h2>
          <p [id]="descId">{{ message() }}</p>
          <div class="actions">
            <button type="button" class="btn btn-secondary" (click)="cancel.emit()">
              {{ cancelLabel() }}
            </button>
            <button
              type="button"
              class="btn"
              [class.btn-danger]="danger()"
              [class.btn-primary]="!danger()"
              (click)="confirm.emit()"
            >
              {{ confirmLabel() }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
  styles: `
    .backdrop {
      position: fixed;
      inset: 0;
      z-index: 70;
      display: grid;
      place-items: center;
      padding: 1rem;
      background: rgba(15, 17, 23, 0.45);
    }

    .dialog {
      width: min(100%, 26rem);
      padding: 1.6rem;
      display: grid;
      gap: 0.95rem;
    }

    h2 {
      font-size: var(--bs-text-xl);
      letter-spacing: -0.02em;
    }

    p {
      color: var(--bs-color-text-muted);
      line-height: var(--bs-leading-relaxed);
    }

    .actions {
      display: flex;
      flex-wrap: wrap;
      justify-content: flex-end;
      gap: 0.7rem;
      margin-top: 0.35rem;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfirmationDialogComponent {
  readonly open = input(false);
  readonly title = input('Are you sure?');
  readonly message = input('This action cannot be undone.');
  readonly confirmLabel = input('Confirm');
  readonly cancelLabel = input('Cancel');
  readonly danger = input(true);

  readonly confirm = output<void>();
  readonly cancel = output<void>();

  readonly titleId = `confirm-title-${crypto.randomUUID()}`;
  readonly descId = `confirm-desc-${crypto.randomUUID()}`;

  private readonly dialogPanel = viewChild<ElementRef<HTMLElement>>('dialogPanel');

  constructor() {
    effect(() => {
      if (this.open()) {
        queueMicrotask(() => this.dialogPanel()?.nativeElement.focus());
      }
    });
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.open()) {
      this.cancel.emit();
    }
  }
}
