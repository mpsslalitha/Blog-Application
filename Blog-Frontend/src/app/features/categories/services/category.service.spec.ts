import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../../environments/environment';
import { CategoryService } from './category.service';

describe('CategoryService', () => {
  let service: CategoryService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
    });
    service = TestBed.inject(CategoryService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('lists and creates categories', () => {
    service.getAll().subscribe((items) => expect(items.length).toBe(1));
    const listReq = httpMock.expectOne(`${environment.apiBaseUrl}/categories`);
    expect(listReq.request.method).toBe('GET');
    listReq.flush([{ id: 1, name: 'Tech', slug: 'tech' }]);

    service.create({ name: 'Design', slug: 'design' }).subscribe((item) => {
      expect(item.id).toBe(2);
    });
    const createReq = httpMock.expectOne(`${environment.apiBaseUrl}/categories`);
    expect(createReq.request.method).toBe('POST');
    expect(createReq.request.body).toEqual({ name: 'Design', slug: 'design' });
    createReq.flush({ id: 2, name: 'Design', slug: 'design' });
  });

  it('updates and deletes categories', () => {
    service.update(1, { name: 'Technology', slug: 'technology' }).subscribe();
    const updateReq = httpMock.expectOne(`${environment.apiBaseUrl}/categories/1`);
    expect(updateReq.request.method).toBe('PUT');
    updateReq.flush({ id: 1, name: 'Technology', slug: 'technology' });

    service.delete(1).subscribe();
    const deleteReq = httpMock.expectOne(`${environment.apiBaseUrl}/categories/1`);
    expect(deleteReq.request.method).toBe('DELETE');
    deleteReq.flush(null);
  });
});
