import { UrlSegment } from '@angular/router';
import { numericPostIdCanMatch } from './post-id.matcher';

describe('numericPostIdCanMatch', () => {
  const match = (paths: string[]) =>
    numericPostIdCanMatch({} as never, paths.map((path) => new UrlSegment(path, {})));

  it('matches numeric post detail paths', () => {
    expect(match(['posts', '42'])).toBeTrue();
  });

  it('rejects writer paths that collide with :id', () => {
    expect(match(['posts', 'new'])).toBeFalse();
    expect(match(['posts', 'mine'])).toBeFalse();
  });

  it('matches numeric edit paths', () => {
    expect(match(['posts', '7', 'edit'])).toBeTrue();
  });
});
