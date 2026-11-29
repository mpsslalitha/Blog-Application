import { ParamMap, Params } from '@angular/router';
import { PostFilterParams } from '../../../core/models/post.model';
import { PostFilterState } from '../components/post-filters/post-filters.component';

export interface ParsedPostQuery {
  filters: PostFilterState;
  page: number;
}

export const DEFAULT_POST_FILTERS: PostFilterState = {
  title: '',
  categoryId: null,
  tagId: null,
  sortBy: 'publishedAt',
  direction: 'DESC',
};

export function parsePostQuery(params: ParamMap): ParsedPostQuery {
  const sortByParam = params.get('sortBy');
  const directionParam = params.get('direction');
  const categoryRaw = params.get('categoryId');
  const tagRaw = params.get('tagId');
  const pageRaw = params.get('page');

  const sortBy =
    sortByParam === 'createdAt' || sortByParam === 'title' || sortByParam === 'publishedAt'
      ? sortByParam
      : DEFAULT_POST_FILTERS.sortBy;
  const direction =
    directionParam === 'ASC' || directionParam === 'DESC'
      ? directionParam
      : DEFAULT_POST_FILTERS.direction;

  const categoryId = categoryRaw != null && categoryRaw !== '' ? Number(categoryRaw) : null;
  const tagId = tagRaw != null && tagRaw !== '' ? Number(tagRaw) : null;

  return {
    page: Math.max(0, Number(pageRaw ?? 0) || 0),
    filters: {
      title: params.get('title') ?? '',
      categoryId: Number.isFinite(categoryId) ? categoryId : null,
      tagId: Number.isFinite(tagId) ? tagId : null,
      sortBy,
      direction,
    },
  };
}

export function toFilterApiParams(
  filters: PostFilterState,
  page: number,
  size: number
): PostFilterParams {
  return {
    title: filters.title.trim() || undefined,
    categoryId: filters.categoryId ?? undefined,
    tagId: filters.tagId ?? undefined,
    page,
    size,
    sortBy: filters.sortBy,
    direction: filters.direction,
  };
}

export function toQueryParams(
  filters: PostFilterState,
  page: number
): Params {
  const isDefaultSort =
    filters.sortBy === DEFAULT_POST_FILTERS.sortBy &&
    filters.direction === DEFAULT_POST_FILTERS.direction;

  return {
    title: filters.title.trim() ? filters.title.trim() : null,
    categoryId: filters.categoryId != null ? String(filters.categoryId) : null,
    tagId: filters.tagId != null ? String(filters.tagId) : null,
    sortBy: isDefaultSort ? null : filters.sortBy,
    direction: isDefaultSort ? null : filters.direction,
    page: page > 0 ? String(page) : null,
  };
}

export function hasActivePostFilters(filters: PostFilterState): boolean {
  return (
    !!filters.title.trim() ||
    filters.categoryId != null ||
    filters.tagId != null ||
    filters.sortBy !== DEFAULT_POST_FILTERS.sortBy ||
    filters.direction !== DEFAULT_POST_FILTERS.direction
  );
}
