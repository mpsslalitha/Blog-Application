import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../../environments/environment';
import { PostImageService } from './post-image.service';

describe('PostImageService', () => {
  let service: PostImageService;
  let httpMock: HttpTestingController;
  const endpoint = `${environment.apiBaseUrl}/posts/4/images`;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
    });
    service = TestBed.inject(PostImageService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('loads images for a post', () => {
    service.list(4).subscribe();

    const req = httpMock.expectOne(endpoint);
    expect(req.request.method).toBe('GET');
    req.flush([]);
  });

  it('uploads one file as multipart form data without a content type', () => {
    const file = new File(['img'], 'beach.png', { type: 'image/png' });

    service.upload(4, file).subscribe();

    const req = httpMock.expectOne(endpoint);
    expect(req.request.method).toBe('POST');
    expect(req.request.body instanceof FormData).toBeTrue();
    const uploaded = (req.request.body as FormData).get('file');
    expect(uploaded instanceof File).toBeTrue();
    expect((uploaded as File).name).toBe('beach.png');
    expect(req.request.headers.has('Content-Type')).toBeFalse();
    req.flush({
      imageId: 9,
      fileName: 'beach.png',
      imageUrl: '/uploads/posts/beach.png',
      contentType: 'image/png',
      fileSize: 3,
    });
  });

  it('deletes an image', () => {
    service.deleteImage(4, 9).subscribe();

    const req = httpMock.expectOne(`${endpoint}/9`);
    expect(req.request.method).toBe('DELETE');
    req.flush(null);
  });

  it('uploads files one at a time and keeps going after a failure', () => {
    const first = new File(['a'], 'ok.png', { type: 'image/png' });
    const second = new File(['b'], 'bad.png', { type: 'image/png' });
    const batches: { uploaded: number; failures: string[] }[] = [];

    service.uploadAll(4, [first, second]).subscribe((event) => {
      if (event.type === 'done') {
        batches.push({
          uploaded: event.batch.uploaded.length,
          failures: event.batch.failures.map((failure) => failure.message),
        });
      }
    });

    const ok = httpMock.expectOne(endpoint);
    expect(((ok.request.body as FormData).get('file') as File).name).toBe('ok.png');
    ok.flush({
      imageId: 1,
      fileName: 'ok.png',
      imageUrl: '/uploads/posts/ok.png',
      contentType: 'image/png',
      fileSize: 1,
    });

    const failed = httpMock.expectOne(endpoint);
    expect(((failed.request.body as FormData).get('file') as File).name).toBe('bad.png');
    failed.flush('Only JPEG, PNG, WebP images are allowed', {
      status: 400,
      statusText: 'Bad Request',
    });

    expect(batches).toEqual([
      {
        uploaded: 1,
        failures: ['Only JPEG, PNG, WebP images are allowed'],
      },
    ]);
  });

  it('sets and clears a cover image', () => {
    service.setCover(4, 9).subscribe();
    const set = httpMock.expectOne(`${endpoint}/9/cover`);
    expect(set.request.method).toBe('PUT');
    set.flush({
      imageId: 9,
      fileName: 'cover.png',
      imageUrl: '/uploads/posts/cover.png',
      contentType: 'image/png',
      fileSize: 3,
      displayOrder: 0,
      coverImage: true,
    });

    service.clearCover(4).subscribe();
    const cleared = httpMock.expectOne(`${endpoint}/cover`);
    expect(cleared.request.method).toBe('DELETE');
    cleared.flush(null);
  });
});
