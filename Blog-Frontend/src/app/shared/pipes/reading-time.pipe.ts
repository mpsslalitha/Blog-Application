import { Pipe, PipeTransform } from '@angular/core';
import { plainText } from '../../features/posts/utils/article-content.util';

@Pipe({
  name: 'readingTime',
  standalone: true,
})
export class ReadingTimePipe implements PipeTransform {
  transform(value: string | null | undefined, wordsPerMinute = 220): string {
    const text = plainText(value);
    if (!text) {
      return '1 min read';
    }

    const words = text.split(/\s+/).length;
    const minutes = Math.max(1, Math.ceil(words / wordsPerMinute));
    return `${minutes} min read`;
  }
}
