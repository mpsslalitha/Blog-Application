import { Tag } from './tag.model';
import { PostImage } from './post-image.model';

export type PostStatus = 'DRAFT' | 'PUBLISHED';

export interface Post {
  id: number;
  title: string;
  content: string;
  status: PostStatus;
  authorId: number;
  authorName: string;
  categoryId: number | null;
  categoryName: string | null;
  tags: Tag[];
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
  images?: PostImage[];
  coverImage?: PostImage | null;
  excerpt?: string | null;
}

export interface PostRequest {
  title: string;
  content: string;
  categoryId: number;
  tagIds: number[];
}

export interface PostFilterParams {
  title?: string;
  categoryId?: number;
  tagId?: number;
  page?: number;
  size?: number;
  sortBy?: 'publishedAt' | 'createdAt' | 'title';
  direction?: 'ASC' | 'DESC';
}
