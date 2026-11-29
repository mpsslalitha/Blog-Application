import { environment } from '../../../../environments/environment';
import { ImageUploadFailure } from '../../../core/models/post-image.model';

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);

export function validateImageFile(file: File): string | null {
  if (file.size <= 0) {
    return 'This file is empty.';
  }

  const type = file.type.toLowerCase();
  const extensionAllowed = /\.(jpe?g|png|webp)$/i.test(file.name);
  const typeAllowed = ALLOWED_TYPES.has(type);
  const typeMissing = type === '' || type === 'application/octet-stream';

  if (!typeAllowed && !(typeMissing && extensionAllowed)) {
    return 'Only JPEG, PNG, or WebP images are allowed.';
  }

  if (file.size > MAX_IMAGE_BYTES) {
    return 'Each image must be 5 MB or smaller.';
  }

  return null;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Turns the API path into a browser URL.
 * Dev uses the `/uploads` proxy. A full API origin is prefixed in production.
 * Also repairs `/uploads/posts<file>` if the stored path is missing a slash.
 */
export function resolveImageSrc(imageUrl: string): string {
  if (!imageUrl) {
    return '';
  }
  if (/^https?:\/\//i.test(imageUrl)) {
    return imageUrl;
  }

  const withSlash = imageUrl.startsWith('/') ? imageUrl : `/${imageUrl}`;
  const path = withSlash.replace(/^\/uploads\/posts(?!\/)/, '/uploads/posts/');

  if (environment.apiBaseUrl.startsWith('http')) {
    const origin = environment.apiBaseUrl.replace(/\/api\/?$/, '');
    return `${origin}${path}`;
  }

  return path;
}

export function formatUploadFailureSummary(failures: ImageUploadFailure[], lead: string): string {
  const count = failures.length;
  const names = failures
    .slice(0, 3)
    .map((failure) => failure.file.name)
    .join(', ');
  const remainder = count > 3 ? ` and ${count - 3} more` : '';
  const noun = count === 1 ? 'image' : 'images';
  return `${lead} ${count} ${noun} failed to upload: ${names}${remainder}.`;
}
