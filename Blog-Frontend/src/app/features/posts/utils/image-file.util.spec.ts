import { environment } from '../../../../environments/environment';
import { ImageUploadFailure } from '../../../core/models/post-image.model';
import {
  formatFileSize,
  formatUploadFailureSummary,
  resolveImageSrc,
  validateImageFile,
} from './image-file.util';

describe('image-file util', () => {
  it('accepts jpeg, png, and webp up to 5 MB', () => {
    expect(validateImageFile(new File(['x'], 'a.jpg', { type: 'image/jpeg' }))).toBeNull();
    expect(validateImageFile(new File(['x'], 'a.png', { type: 'image/png' }))).toBeNull();
    expect(validateImageFile(new File(['x'], 'a.webp', { type: 'image/webp' }))).toBeNull();
    expect(validateImageFile(new File(['x'], 'a.jpg', { type: '' }))).toBeNull();
  });

  it('rejects empty files, other types, and files over 5 MB', () => {
    expect(validateImageFile(new File([], 'empty.png', { type: 'image/png' }))).toBe(
      'This file is empty.'
    );
    expect(validateImageFile(new File(['x'], 'anim.gif', { type: 'image/gif' }))).toContain('WebP');
    expect(
      validateImageFile(new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'big.png', { type: 'image/png' }))
    ).toContain('5 MB');
  });

  it('formats file sizes', () => {
    expect(formatFileSize(900)).toBe('900 B');
    expect(formatFileSize(2048)).toBe('2 KB');
    expect(formatFileSize(1.5 * 1024 * 1024)).toBe('1.5 MB');
  });

  it('builds an absolute image url and repairs a missing slash', () => {
    expect(environment.apiBaseUrl.startsWith('http')).toBeTrue();
    expect(resolveImageSrc('/uploads/posts/photo.jpg')).toBe(
      'http://localhost:8080/uploads/posts/photo.jpg'
    );
    expect(resolveImageSrc('/uploads/postsphoto.jpg')).toBe(
      'http://localhost:8080/uploads/posts/photo.jpg'
    );
    expect(resolveImageSrc('https://cdn.example/photo.jpg')).toBe('https://cdn.example/photo.jpg');
  });

  it('summarizes upload failures', () => {
    const failures: ImageUploadFailure[] = [
      { file: new File(['a'], 'one.png'), message: 'nope' },
      { file: new File(['b'], 'two.png'), message: 'nope' },
    ];

    expect(formatUploadFailureSummary(failures, 'Saved, but')).toBe(
      'Saved, but 2 images failed to upload: one.png, two.png.'
    );
  });
});
