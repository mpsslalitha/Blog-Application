import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { Page } from '../../../core/models/page.model';
import { Post, PostFilterParams, PostRequest } from '../../../core/models/post.model';

@Injectable({ providedIn: 'root' })
export class PostService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/posts`;

  getPublishedPosts(
    page = 0,
    size = 10,
    sortBy: PostFilterParams['sortBy'] = 'publishedAt',
    direction: PostFilterParams['direction'] = 'DESC'
  ): Observable<Page<Post>> {
    const params = new HttpParams()
      .set('page', page)
      .set('size', size)
      .set('sortBy', sortBy ?? 'publishedAt')
      .set('direction', direction ?? 'DESC');

    return this.http.get<Page<Post>>(`${this.baseUrl}/published`, { params });
  }

  filterPosts(filters: PostFilterParams): Observable<Page<Post>> {
    let params = new HttpParams()
      .set('page', filters.page ?? 0)
      .set('size', filters.size ?? 10)
      .set('sortBy', filters.sortBy ?? 'publishedAt')
      .set('direction', filters.direction ?? 'DESC');

    if (filters.title?.trim()) {
      params = params.set('title', filters.title.trim());
    }
    if (filters.categoryId != null) {
      params = params.set('categoryId', filters.categoryId);
    }
    if (filters.tagId != null) {
      params = params.set('tagId', filters.tagId);
    }

    return this.http.get<Page<Post>>(`${this.baseUrl}/filter`, { params });
  }

  getPostById(id: number): Observable<Post> {
    return this.http.get<Post>(`${this.baseUrl}/${id}`);
  }

  getMyPosts(): Observable<Post[]> {
    return this.http.get<Post[]>(`${this.baseUrl}/my-posts`);
  }

  createPost(payload: PostRequest): Observable<Post> {
    return this.http.post<Post>(this.baseUrl, payload);
  }

  updatePost(id: number, payload: PostRequest): Observable<Post> {
    return this.http.put<Post>(`${this.baseUrl}/${id}`, payload);
  }

  deletePost(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }

  publishPost(id: number): Observable<Post> {
    return this.http.patch<Post>(`${this.baseUrl}/${id}/publish`, {});
  }

  unpublishPost(id: number): Observable<Post> {
    return this.http.patch<Post>(`${this.baseUrl}/${id}/unpublish`, {});
  }
}
