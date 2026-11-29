import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Post } from '../../../../core/models/post.model';
import { ExcerptPipe } from '../../../../shared/pipes/excerpt.pipe';
import { ImageSrcPipe } from '../../../../shared/pipes/image-src.pipe';
import { ReadingTimePipe } from '../../../../shared/pipes/reading-time.pipe';

@Component({
  selector: 'app-post-card',
  standalone: true,
  imports: [RouterLink, DatePipe, ExcerptPipe, ImageSrcPipe, ReadingTimePipe],
  templateUrl: './post-card.component.html',
  styleUrl: './post-card.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PostCardComponent {
  readonly post = input.required<Post>();
}
