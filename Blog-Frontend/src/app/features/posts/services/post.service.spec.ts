import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../../environments/environment';
import { Page } from '../../../core/models/page.model';
import { Post } from '../../../core/models/post.model';
import { PostService } from './post.service';

describe('PostService', () => {
  let service: PostService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
    });
    service = TestBed.inject(PostService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('requests published posts with pagination params', () => {
    const mockPage: Page<Post> = {
      content: [],
      totalElements: 0,
      totalPages: 0,
      size: 9,
      number: 0,
      numberOfElements: 0,
      first: true,
      last: true,
      empty: true,
    };

    service.getPublishedPosts(0, 9, 'publishedAt', 'DESC').subscribe((page) => {
      expect(page).toEqual(mockPage);
    });

    const req = httpMock.expectOne(
      `${environment.apiBaseUrl}/posts/published?page=0&size=9&sortBy=publishedAt&direction=DESC`
    );
    expect(req.request.method).toBe('GET');
    req.flush(mockPage);
  });

  it('requests filtered posts with optional query params', () => {
    service
      .filterPosts({
        title: 'angular',
        categoryId: 2,
        tagId: 5,
        page: 1,
        size: 9,
        sortBy: 'title',
        direction: 'ASC',
      })
      .subscribe();

    const req = httpMock.expectOne(
      (request) =>
        request.url === `${environment.apiBaseUrl}/posts/filter` &&
        request.params.get('title') === 'angular' &&
        request.params.get('categoryId') === '2' &&
        request.params.get('tagId') === '5' &&
        request.params.get('page') === '1' &&
        request.params.get('sortBy') === 'title'
    );
    expect(req.request.method).toBe('GET');
    req.flush({
      content: [],
      totalElements: 0,
      totalPages: 0,
      size: 9,
      number: 1,
      numberOfElements: 0,
      first: false,
      last: true,
      empty: true,
    });
  });
});
