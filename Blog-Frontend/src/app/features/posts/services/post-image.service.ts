import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, concatMap, from, map, of } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  ImageUploadBatch,
  ImageUploadEvent,
  PostImage,
} from '../../../core/models/post-image.model';
import { ErrorHandlerService } from '../../../core/services/error-handler.service';

@Injectable({ providedIn: 'root' })
export class PostImageService {
  private readonly http = inject(HttpClient);
  private readonly errorHandler = inject(ErrorHandlerService);

  list(postId: number): Observable<PostImage[]> {
    return this.http.get<PostImage[]>(this.endpoint(postId));
  }

  /**
   * Sends one image as multipart `file`.
   * Content-Type is left unset so the browser can add the boundary.
   * The auth interceptor adds the JWT on its own.
   */
  upload(postId: number, file: File): Observable<PostImage> {
    const body = new FormData();
    body.append('file', file, file.name);
    return this.http.post<PostImage>(this.endpoint(postId), body);
  }

  deleteImage(postId: number, imageId: number): Observable<void> {
    return this.http.delete<void>(`${this.endpoint(postId)}/${imageId}`);
  }

  setCover(postId: number, imageId: number): Observable<PostImage> {
    return this.http.put<PostImage>(`${this.endpoint(postId)}/${imageId}/cover`, {});
  }

  clearCover(postId: number): Observable<void> {
    return this.http.delete<void>(`${this.endpoint(postId)}/cover`);
  }

  updateOrder(postId: number, imageIds: number[]): Observable<PostImage[]> {
    return this.http.put<PostImage[]>(`${this.endpoint(postId)}/order`, { imageIds });
  }

  uploadAll(postId: number, files: File[]): Observable<ImageUploadEvent> {
    const total = files.length;
    if (total === 0) {
      return of<ImageUploadEvent>({ type: 'done', batch: { uploaded: [], failures: [] } });
    }

    return new Observable<ImageUploadEvent>((subscriber) => {
      const uploaded: PostImage[] = [];
      const failures: ImageUploadBatch['failures'] = [];
      let completed = 0;

      subscriber.next({ type: 'progress', completed, total });

      const subscription = from(files)
        .pipe(
          concatMap((file) =>
            this.upload(postId, file).pipe(
              map((image) => ({ ok: true as const, image, file })),
              catchError((error: unknown) =>
                of({
                  ok: false as const,
                  file,
                  message: this.errorHandler.getMessage(error, `Unable to upload ${file.name}.`),
                })
              )
            )
          )
        )
        .subscribe({
          next: (result) => {
            completed += 1;
            if (result.ok) {
              uploaded.push(result.image);
            } else {
              failures.push({ file: result.file, message: result.message });
            }
            subscriber.next({ type: 'progress', completed, total });
          },
          error: (error: unknown) => subscriber.error(error),
          complete: () => {
            subscriber.next({ type: 'done', batch: { uploaded, failures } });
            subscriber.complete();
          },
        });

      return () => subscription.unsubscribe();
    });
  }

  private endpoint(postId: number): string {
    return `${environment.apiBaseUrl}/posts/${postId}/images`;
  }
}
