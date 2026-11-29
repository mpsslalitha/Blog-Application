import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { LucideAngularModule, X } from 'lucide-angular';
import { NotificationService } from '../../../core/services/notification.service';

@Component({
  selector: 'app-toast',
  standalone: true,
  imports: [LucideAngularModule],
  template: `
    <div class="toast-region" aria-live="polite" aria-relevant="additions">
      @for (toast of notifications.notifications(); track toast.id) {
        <div class="toast" [class]="toast.type" role="status">
          <p>{{ toast.message }}</p>
          <button
            type="button"
            class="btn btn-ghost btn-icon btn-sm"
            [attr.aria-label]="'Dismiss notification'"
            (click)="notifications.dismiss(toast.id)"
          >
            <lucide-icon [img]="closeIcon" [size]="16" aria-hidden="true" />
          </button>
        </div>
      }
    </div>
  `,
  styles: `
    .toast-region {
      position: fixed;
      left: 50%;
      right: auto;
      bottom: 1rem;
      z-index: 60;
      display: grid;
      gap: 0.75rem;
      width: min(24rem, calc(100vw - 2rem));
      transform: translateX(-50%);
    }

    @media (min-width: 640px) {
      .toast-region {
        left: auto;
        right: 1rem;
        transform: none;
      }
    }

    .toast {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 0.75rem;
      padding: 0.9rem 1rem;
      border-radius: var(--bs-radius-md);
      border: 1px solid var(--bs-color-border);
      background: var(--bs-color-surface-elevated);
      box-shadow: var(--bs-shadow-md);
      animation: rise 180ms ease;
    }

    .toast p {
      margin: 0;
      font-size: var(--bs-text-sm);
    }

    .success {
      border-color: color-mix(in srgb, var(--bs-color-success) 35%, var(--bs-color-border));
      background: var(--bs-color-success-soft);
    }

    .error {
      border-color: color-mix(in srgb, var(--bs-color-danger) 35%, var(--bs-color-border));
      background: var(--bs-color-danger-soft);
    }

    .warning {
      border-color: color-mix(in srgb, var(--bs-color-warning) 35%, var(--bs-color-border));
      background: var(--bs-color-warning-soft);
    }

    .info {
      border-color: color-mix(in srgb, var(--bs-color-info) 35%, var(--bs-color-border));
      background: var(--bs-color-info-soft);
    }

    @keyframes rise {
      from {
        opacity: 0;
        transform: translateY(0.5rem);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ToastComponent {
  readonly notifications = inject(NotificationService);
  readonly closeIcon = X;
}
