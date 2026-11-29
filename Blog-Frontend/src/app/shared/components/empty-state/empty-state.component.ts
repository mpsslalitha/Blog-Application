import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { LucideAngularModule, Inbox } from 'lucide-angular';

@Component({
  selector: 'app-empty-state',
  standalone: true,
  imports: [LucideAngularModule],
  template: `
    <div class="empty surface-card" role="status">
      <lucide-icon [img]="inboxIcon" [size]="28" [strokeWidth]="1.75" aria-hidden="true" />
      <h2>{{ title() }}</h2>
      <p>{{ message() }}</p>
      <ng-content />
    </div>
  `,
  styles: `
    .empty {
      display: grid;
      justify-items: center;
      gap: 0.85rem;
      padding: clamp(2.25rem, 5vw, 3rem) var(--bs-space-5);
      text-align: center;
      color: var(--bs-color-text-muted);
    }

    h2 {
      font-size: var(--bs-text-xl);
      color: var(--bs-color-text);
      letter-spacing: -0.02em;
    }

    p {
      max-width: 28rem;
      line-height: var(--bs-leading-relaxed);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmptyStateComponent {
  readonly title = input('Nothing here yet');
  readonly message = input('Check back soon for new content.');
  readonly inboxIcon = Inbox;
}
