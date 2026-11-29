import { toSlug } from './slug.util';

describe('toSlug', () => {
  it('normalizes names into URL-safe slugs', () => {
    expect(toSlug('  Software Development! ')).toBe('software-development');
    expect(toSlug('Full--Stack')).toBe('full-stack');
    expect(toSlug("Reader's Choice")).toBe('readers-choice');
  });
});
