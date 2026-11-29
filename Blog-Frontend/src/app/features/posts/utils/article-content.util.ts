import { AbstractControl, ValidationErrors } from '@angular/forms';

const HTML_TAG = /<\/?[a-z][^>]*>/i;

export function isHtmlContent(value: string | null | undefined): boolean {
  return !!value && HTML_TAG.test(value);
}

export function plainText(value: string | null | undefined): string {
  if (!value) {
    return '';
  }

  return value
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

export function articleContentRequired(control: AbstractControl): ValidationErrors | null {
  const value = String(control.value ?? '');
  if (/<img\b/i.test(value)) {
    return null;
  }
  return plainText(value) ? null : { required: true };
}

export function editorHtml(value: string | null | undefined): string {
  if (!value?.trim()) {
    return '';
  }
  if (isHtmlContent(value)) {
    return value;
  }

  return value
    .split(/\n{2,}/)
    .map((block) => `<p>${escapeHtml(block).replace(/\n/g, '<br>')}</p>`)
    .join('');
}

const UPLOAD_SRC = /\/uploads\/posts\/?([A-Za-z0-9._-]+)(?:[?#][^"']*)?$/;

export function canonicalUploadSrc(value: string | null | undefined): string | null {
  if (!value || value.includes('..') || value.includes('\\')) {
    return null;
  }
  const trimmed = value.trim().split(/[?#]/, 1)[0];
  const match = trimmed.match(UPLOAD_SRC);
  return match ? `/uploads/posts/${match[1]}` : null;
}

export function normalizeEditorHtml(html: string): string {
  return html.replace(/<img\b[^>]*>/gi, (tag) => {
    const srcMatch = /\ssrc=(["'])(.*?)\1/i.exec(tag);
    if (!srcMatch) {
      return tag;
    }
    const canonical = canonicalUploadSrc(srcMatch[2]);
    if (!canonical) {
      return tag;
    }
    return tag.replace(srcMatch[0], ` src="${canonical}"`);
  });
}

export function imageIdsIn(html: string): number[] {
  const ids: number[] = [];
  const pattern = /data-image-id="(\d+)"/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(html)) !== null) {
    ids.push(Number(match[1]));
  }
  return ids;
}

function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function contentWithLegacyImages(
  content: string,
  images: { imageId: number; imageUrl: string; fileName: string; coverImage?: boolean }[] | undefined
): string {
  if (!images?.length) {
    return content;
  }
  const base = isHtmlContent(content) ? content : content;
  const present = new Set(imageIdsIn(base));
  const extras = images
    .filter(
      (image) =>
        !image.coverImage &&
        !present.has(image.imageId) &&
        !base.includes(image.imageUrl)
    )
    .map(
      (image) =>
        `<p><img src="${image.imageUrl}" alt="${escapeHtml(image.fileName || 'Article image')}" data-image-id="${image.imageId}" data-align="center" data-width="100"></p>`
    )
    .join('');
  if (!extras) {
    return content;
  }
  return `${isHtmlContent(content) ? content : editorHtml(content)}${extras}`;
}
