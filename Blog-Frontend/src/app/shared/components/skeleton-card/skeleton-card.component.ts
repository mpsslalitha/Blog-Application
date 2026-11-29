import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-skeleton-card',
  standalone: true,
  template: `
    <div class="skeleton-grid" [attr.aria-busy]="true" aria-label="Loading content">
      @for (item of items; track item) {
        <article class="skeleton surface-card">
          <div class="line title shimmer"></div>
          <div class="line shimmer"></div>
          <div class="line short shimmer"></div>
          <div class="meta">
            <span class="chip shimmer"></span>
            <span class="chip shimmer"></span>
          </div>
        </article>
      }
    </div>
  `,
  styles: `
    .skeleton-grid {
      display: grid;
      gap: 1rem;
    }

    .skeleton {
      display: grid;
      gap: 0.85rem;
      padding: var(--bs-card-pad);
    }

    .line,
    .chip {
      border-radius: 999px;
      background: var(--bs-color-border);
    }

    .line {
      height: 0.85rem;
      width: 100%;
    }

    .title {
      height: 1.2rem;
      width: 70%;
    }

    .short {
      width: 55%;
    }

    .meta {
      display: flex;
      gap: 0.5rem;
      margin-top: 0.5rem;
    }

    .chip {
      width: 4.5rem;
      height: 1.5rem;
      border-radius: 0.5rem;
    }

    .shimmer {
      background: linear-gradient(
        90deg,
        var(--bs-color-border) 0%,
        color-mix(in srgb, var(--bs-color-surface) 70%, var(--bs-color-border)) 50%,
        var(--bs-color-border) 100%
      );
      background-size: 200% 100%;
      animation: shimmer 1.2s ease-in-out infinite;
    }

    @keyframes shimmer {
      to {
        background-position: -200% 0;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SkeletonCardComponent {
  readonly count = input(3);

  get items(): number[] {
    return Array.from({ length: this.count() }, (_, index) => index);
  }
}
