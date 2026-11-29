import { Pipe, PipeTransform } from '@angular/core';
import { resolveImageSrc } from '../../features/posts/utils/image-file.util';

@Pipe({
  name: 'imageSrc',
  standalone: true,
})
export class ImageSrcPipe implements PipeTransform {
  transform(imageUrl: string | null | undefined): string {
    return imageUrl ? resolveImageSrc(imageUrl) : '';
  }
}
