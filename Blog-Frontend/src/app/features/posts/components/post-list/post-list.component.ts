import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Post } from '../../../../core/models/post.model';
import { PostCardComponent } from '../post-card/post-card.component';

@Component({
  selector: 'app-post-list',
  standalone: true,
  imports: [PostCardComponent],
  template: `
    <div class="post-list" role="list">
      @for (post of posts(); track post.id) {
        <app-post-card role="listitem" [post]="post" />
      }
    </div>
  `,
  styles: `
    .post-list {
      display: grid;
      gap: 1rem;
    }

    @media (min-width: 900px) {
      .post-list {
        gap: 1.15rem;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PostListComponent {
  readonly posts = input.required<Post[]>();
}
