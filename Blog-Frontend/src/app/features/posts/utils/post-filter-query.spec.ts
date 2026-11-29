import { convertToParamMap } from '@angular/router';
import {
  hasActivePostFilters,
  parsePostQuery,
  toFilterApiParams,
  toQueryParams,
} from './post-filter-query';

describe('post-filter-query utils', () => {
  it('parses combined filter query params', () => {
    const parsed = parsePostQuery(
      convertToParamMap({
        title: 'angular',
        categoryId: '2',
        tagId: '5',
        sortBy: 'title',
        direction: 'ASC',
        page: '1',
      })
    );

    expect(parsed).toEqual({
      page: 1,
      filters: {
        title: 'angular',
        categoryId: 2,
        tagId: 5,
        sortBy: 'title',
        direction: 'ASC',
      },
    });
  });

  it('builds API params and omits empty title', () => {
    expect(
      toFilterApiParams(
        {
          title: '  ',
          categoryId: 3,
          tagId: null,
          sortBy: 'publishedAt',
          direction: 'DESC',
        },
        0,
        9
      )
    ).toEqual({
      title: undefined,
      categoryId: 3,
      tagId: undefined,
      page: 0,
      size: 9,
      sortBy: 'publishedAt',
      direction: 'DESC',
    });
  });

  it('serializes bookmarkable query params and detects active filters', () => {
    const filters = {
      title: 'jpa',
      categoryId: 1,
      tagId: null,
      sortBy: 'createdAt' as const,
      direction: 'ASC' as const,
    };

    expect(hasActivePostFilters(filters)).toBeTrue();
    expect(toQueryParams(filters, 2)).toEqual({
      title: 'jpa',
      categoryId: '1',
      tagId: null,
      sortBy: 'createdAt',
      direction: 'ASC',
      page: '2',
    });
  });
});
