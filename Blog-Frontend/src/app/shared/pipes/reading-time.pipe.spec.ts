import { ReadingTimePipe } from './reading-time.pipe';

describe('ReadingTimePipe', () => {
  const pipe = new ReadingTimePipe();

  it('returns at least one minute for short content', () => {
    expect(pipe.transform('Hello world')).toBe('1 min read');
  });

  it('estimates minutes from word count', () => {
    const words = Array.from({ length: 440 }, () => 'word').join(' ');
    expect(pipe.transform(words)).toBe('2 min read');
  });
});
