import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found-page',
  standalone: true,
  imports: [RouterLink],
  template: `
    <section class="container page-shell not-found">
      <p class="code">404</p>
      <h1>Page not found</h1>
      <p>The page you’re looking for doesn’t exist or may have moved.</p>
      <a routerLink="/" class="btn btn-primary">Back to home</a>
    </section>
  `,
  styles: `
    .not-found {
      display: grid;
      justify-items: start;
      gap: 1rem;
      max-width: 34rem;
      min-height: 52vh;
      align-content: center;
    }

    .code {
      font-family: var(--bs-font-display);
      font-size: clamp(2.5rem, 5vw, 3.25rem);
      font-weight: 700;
      color: var(--bs-color-primary);
      line-height: 1;
      letter-spacing: -0.04em;
    }

    h1 {
      letter-spacing: -0.03em;
    }

    p:not(.code) {
      color: var(--bs-color-text-muted);
      line-height: var(--bs-leading-relaxed);
      margin-bottom: 0.35rem;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotFoundPage {}
