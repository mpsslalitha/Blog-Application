import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../../environments/environment';
import { AiService } from './ai.service';

describe('AiService', () => {
  let service: AiService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
    });
    service = TestBed.inject(AiService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('posts the text and operation to the writing assistant', () => {
    service.generate({ text: 'A draft.', operation: 'IMPROVE' }).subscribe((response) => {
      expect(response.text).toBe('A clearer draft.');
    });

    const request = httpMock.expectOne(`${environment.apiBaseUrl}/ai/generate`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ text: 'A draft.', operation: 'IMPROVE' });
    request.flush({ text: 'A clearer draft.' });
  });
});
