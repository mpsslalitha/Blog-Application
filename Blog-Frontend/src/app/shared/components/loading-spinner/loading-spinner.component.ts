import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-loading-spinner',
  standalone: true,
  template: `
    <div
      class="spinner-wrap"
      [class.block]="block()"
      role="status"
      [attr.aria-label]="label()"
    >
      <span class="spinner" aria-hidden="true"></span>
      @if (label()) {
        <span class="label">{{ label() }}</span>
      }
    </div>
  `,
  styles: `
    .spinner-wrap {
      display: inline-flex;
      align-items: center;
      gap: 0.75rem;
      color: var(--bs-color-text-muted);
    }

    .spinner-wrap.block {
      display: flex;
      justify-content: center;
      width: 100%;
      min-height: 8rem;
    }

    .spinner {
      width: 1.25rem;
      height: 1.25rem;
      border: 2px solid var(--bs-color-border-strong);
      border-top-color: var(--bs-color-primary);
      border-radius: 50%;
      animation: spin 0.7s linear infinite;
    }

    .label {
      font-size: var(--bs-text-sm);
    }

    @keyframes spin {
      to {
        transform: rotate(360deg);
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoadingSpinnerComponent {
  readonly label = input('Loading');
  readonly block = input(false);
}
