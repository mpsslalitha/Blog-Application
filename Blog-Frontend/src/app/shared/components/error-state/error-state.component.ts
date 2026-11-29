import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { LucideAngularModule, TriangleAlert } from 'lucide-angular';

@Component({
  selector: 'app-error-state',
  standalone: true,
  imports: [LucideAngularModule],
  template: `
    <div class="error surface-card" role="alert">
      <lucide-icon [img]="alertIcon" [size]="28" [strokeWidth]="1.75" aria-hidden="true" />
      <h2>{{ title() }}</h2>
      <p>{{ message() }}</p>
      @if (showRetry()) {
        <button type="button" class="btn btn-secondary" (click)="retry.emit()">
          Try again
        </button>
      }
    </div>
  `,
  styles: `
    .error {
      display: grid;
      justify-items: center;
      gap: 0.85rem;
      padding: clamp(2.25rem, 5vw, 3rem) var(--bs-space-5);
      text-align: center;
      border-color: color-mix(in srgb, var(--bs-color-danger) 25%, var(--bs-color-border));
      background: var(--bs-color-danger-soft);
    }

    h2 {
      font-size: var(--bs-text-xl);
      letter-spacing: -0.02em;
    }

    p {
      max-width: 30rem;
      color: var(--bs-color-text-muted);
      line-height: var(--bs-leading-relaxed);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ErrorStateComponent {
  readonly title = input('Something went wrong');
  readonly message = input('Please try again in a moment.');
  readonly showRetry = input(true);
  readonly retry = output<void>();
  readonly alertIcon = TriangleAlert;
}
