import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { Comment, CommentRequest } from '../../../core/models/comment.model';

@Injectable({ providedIn: 'root' })
export class CommentService {
  private readonly http = inject(HttpClient);
  private readonly apiBase = environment.apiBaseUrl;

  getByPost(postId: number): Observable<Comment[]> {
    return this.http.get<Comment[]>(`${this.apiBase}/posts/${postId}/comments`);
  }

  add(postId: number, payload: CommentRequest): Observable<Comment> {
    return this.http.post<Comment>(`${this.apiBase}/posts/${postId}/comments`, payload);
  }

  update(commentId: number, payload: CommentRequest): Observable<Comment> {
    return this.http.put<Comment>(`${this.apiBase}/comments/${commentId}`, payload);
  }

  delete(commentId: number): Observable<void> {
    return this.http.delete<void>(`${this.apiBase}/comments/${commentId}`);
  }
}
