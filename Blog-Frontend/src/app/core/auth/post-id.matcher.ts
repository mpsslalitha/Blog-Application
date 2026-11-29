import { CanMatchFn } from '@angular/router';

/** Only match `posts/:id` when `:id` is numeric so `new` / `mine` are not treated as IDs. */
export const numericPostIdCanMatch: CanMatchFn = (_route, segments) => {
  if (segments.length < 2 || segments[0].path !== 'posts') {
    return false;
  }
  return /^\d+$/.test(segments[1].path);
};
