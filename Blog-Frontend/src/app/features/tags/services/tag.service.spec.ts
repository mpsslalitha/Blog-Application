import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../../environments/environment';
import { TagService } from './tag.service';

describe('TagService', () => {
  let service: TagService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
    });
    service = TestBed.inject(TagService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('supports tag CRUD including update', () => {
    service.getAll().subscribe((items) => expect(items.length).toBe(1));
    httpMock.expectOne(`${environment.apiBaseUrl}/tags`).flush([
      { id: 1, name: 'Angular', slug: 'angular' },
    ]);

    service.create({ name: 'Java', slug: 'java' }).subscribe();
    const createReq = httpMock.expectOne(`${environment.apiBaseUrl}/tags`);
    expect(createReq.request.method).toBe('POST');
    createReq.flush({ id: 2, name: 'Java', slug: 'java' });

    service.update(2, { name: 'Java 21', slug: 'java-21' }).subscribe();
    const updateReq = httpMock.expectOne(`${environment.apiBaseUrl}/tags/2`);
    expect(updateReq.request.method).toBe('PUT');
    updateReq.flush({ id: 2, name: 'Java 21', slug: 'java-21' });

    service.delete(2).subscribe();
    const deleteReq = httpMock.expectOne(`${environment.apiBaseUrl}/tags/2`);
    expect(deleteReq.request.method).toBe('DELETE');
    deleteReq.flush(null);
  });
});
