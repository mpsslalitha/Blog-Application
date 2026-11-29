import { Pipe, PipeTransform } from '@angular/core';
import { plainText } from '../../features/posts/utils/article-content.util';

@Pipe({
  name: 'excerpt',
  standalone: true,
})
export class ExcerptPipe implements PipeTransform {
  transform(value: string | null | undefined, maxLength = 160): string {
    if (!value) {
      return '';
    }

    const normalized = plainText(value);
    if (normalized.length <= maxLength) {
      return normalized;
    }

    return `${normalized.slice(0, maxLength).trimEnd()}…`;
  }
}
