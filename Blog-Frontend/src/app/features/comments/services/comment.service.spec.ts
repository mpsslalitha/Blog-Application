import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../../environments/environment';
import { CommentService } from './comment.service';

describe('CommentService', () => {
  let service: CommentService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
    });
    service = TestBed.inject(CommentService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('loads comments for a post', () => {
    service.getByPost(12).subscribe((comments) => {
      expect(comments.length).toBe(1);
      expect(comments[0].commentId).toBe(3);
    });

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/posts/12/comments`);
    expect(req.request.method).toBe('GET');
    req.flush([
      {
        commentId: 3,
        content: 'Nice post',
        postId: 12,
        authorId: 1,
        authorName: 'Jane',
        createdAt: '2026-01-01T00:00:00Z',
        updatedAt: '2026-01-01T00:00:00Z',
      },
    ]);
  });

  it('creates a comment without authorId', () => {
    service.add(12, { content: 'Hello' }).subscribe();

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/posts/12/comments`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ content: 'Hello' });
    expect(req.request.body.authorId).toBeUndefined();
    req.flush({
      commentId: 9,
      content: 'Hello',
      postId: 12,
      authorId: 1,
      authorName: 'Jane',
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-01T00:00:00Z',
    });
  });

  it('updates and deletes comments by id', () => {
    service.update(9, { content: 'Updated' }).subscribe();
    const updateReq = httpMock.expectOne(`${environment.apiBaseUrl}/comments/9`);
    expect(updateReq.request.method).toBe('PUT');
    updateReq.flush({
      commentId: 9,
      content: 'Updated',
      postId: 12,
      authorId: 1,
      authorName: 'Jane',
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-02T00:00:00Z',
    });

    service.delete(9).subscribe();
    const deleteReq = httpMock.expectOne(`${environment.apiBaseUrl}/comments/9`);
    expect(deleteReq.request.method).toBe('DELETE');
    deleteReq.flush(null);
  });
});
