import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { PostImage } from '../../../../core/models/post-image.model';
import { canonicalUploadSrc, isHtmlContent } from '../../utils/article-content.util';
import { resolveImageSrc } from '../../utils/image-file.util';

@Component({
  selector: 'app-article-body',
  standalone: true,
  templateUrl: './article-body.component.html',
  styleUrl: './article-body.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ArticleBodyComponent {
  readonly content = input<string | null>(null);
  readonly images = input<PostImage[]>([]);

  readonly html = computed(() => {
    const value = this.content();
    if (!value || !isHtmlContent(value)) {
      return null;
    }
    return this.withLoadableImages(value);
  });

  readonly plainImages = computed(() => {
    const value = this.content();
    if (value && isHtmlContent(value)) {
      return null;
    }
    const tags = this.imageTags(this.images().filter((image) => !image.coverImage));
    return tags || null;
  });

  private withLoadableImages(html: string): string {
    const images = this.images();
    const byId = new Map(images.map((image) => [String(image.imageId), image.imageUrl]));
    const used = new Set<string>();

    const rewritten = html.replace(/<img\b([^>]*)>/gi, (tag, attrs: string) => {
      const id = /data-image-id="(\d+)"/i.exec(attrs)?.[1];
      const currentSrc = /\ssrc=(["'])(.*?)\1/i.exec(tag)?.[2];
      const fromMetadata = id ? byId.get(id) : undefined;
      const canonical = canonicalUploadSrc(fromMetadata || currentSrc);
      if (id) {
        used.add(id);
      }
      if (!canonical) {
        return tag;
      }
      const src = resolveImageSrc(canonical);
      if (/\ssrc=(["'])/i.test(tag)) {
        return tag.replace(/\ssrc=(["']).*?\1/i, ` src="${src}"`);
      }
      return `<img src="${src}"${attrs}>`;
    });

    const extras = this.imageTags(
      images.filter(
        (image) =>
          !image.coverImage &&
          !used.has(String(image.imageId)) &&
          !rewritten.includes(image.imageUrl) &&
          !rewritten.includes(resolveImageSrc(image.imageUrl))
      )
    );

    return extras ? `${rewritten}${extras}` : rewritten;
  }

  private imageTags(images: PostImage[]): string {
    return images
      .map((image) => {
        const alt = (image.fileName || 'Article image')
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;');
        return `<img src="${resolveImageSrc(image.imageUrl)}" alt="${alt}" data-image-id="${image.imageId}">`;
      })
      .join('');
  }
}
