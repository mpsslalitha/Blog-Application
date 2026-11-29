import {
  articleContentRequired,
  canonicalUploadSrc,
  contentWithLegacyImages,
  editorHtml,
  isHtmlContent,
  normalizeEditorHtml,
  plainText,
} from './article-content.util';
import { FormControl } from '@angular/forms';

describe('article content helpers', () => {
  it('leaves plain text unchanged and converts it only for the editor', () => {
    expect(isHtmlContent('Hello\n\nWorld')).toBeFalse();
    expect(plainText('Hello <strong>World</strong>')).toBe('Hello World');
    expect(editorHtml('Hello\n\nWorld')).toBe('<p>Hello</p><p>World</p>');
  });

  it('treats an image-only article as content', () => {
    const control = new FormControl('<img src="/uploads/posts/a.png" alt="">');
    expect(articleContentRequired(control)).toBeNull();
    expect(articleContentRequired(new FormControl('<p></p>'))).toEqual({ required: true });
  });

  it('appends legacy images that are missing from the article', () => {
    const html = contentWithLegacyImages('A plain story', [
      {
        imageId: 4,
        imageUrl: '/uploads/posts/a.png',
        fileName: 'a.png',
        coverImage: false,
      },
    ]);

    expect(html).toContain('data-image-id="4"');
    expect(html).toContain('A plain story');
  });

  it('stores editor images as root-relative upload paths', () => {
    const html = normalizeEditorHtml(
      '<p>Text</p><img src="http://localhost:4200/uploads/posts/photo.png" alt="Photo">'
    );

    expect(canonicalUploadSrc('http://localhost:8080/uploads/posts/photo.png')).toBe(
      '/uploads/posts/photo.png'
    );
    expect(canonicalUploadSrc('/uploads/postsphoto.png')).toBe('/uploads/posts/photo.png');
    expect(html).toContain('src="/uploads/posts/photo.png"');
    expect(html).not.toContain('localhost');
  });
});
