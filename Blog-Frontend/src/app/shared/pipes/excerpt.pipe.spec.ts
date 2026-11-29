import { ExcerptPipe } from './excerpt.pipe';

describe('ExcerptPipe', () => {
  const pipe = new ExcerptPipe();

  it('returns empty string for blank input', () => {
    expect(pipe.transform('')).toBe('');
    expect(pipe.transform(null)).toBe('');
  });

  it('truncates long content with an ellipsis', () => {
    const value = 'a'.repeat(200);
    expect(pipe.transform(value, 50)).toBe(`${'a'.repeat(50)}…`);
  });

  it('strips markup before building an excerpt', () => {
    expect(pipe.transform('<h2>Title</h2><p>Hello world</p>', 40)).toBe('Title Hello world');
  });
});
