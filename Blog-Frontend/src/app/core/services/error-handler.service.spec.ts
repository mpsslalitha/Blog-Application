import { HttpErrorResponse } from '@angular/common/http';
import { ErrorHandlerService } from './error-handler.service';

describe('ErrorHandlerService', () => {
  const service = new ErrorHandlerService();

  it('prefers backend ErrorResponse messages', () => {
    const error = new HttpErrorResponse({
      status: 409,
      error: { status: 409, message: 'Email already exists', timestamp: '2026-01-01T00:00:00Z' },
    });

    expect(service.getMessage(error)).toBe('Email already exists');
  });

  it('maps common status codes when body has no message', () => {
    expect(service.getMessage(new HttpErrorResponse({ status: 0 }))).toContain('reach the server');
    expect(service.getMessage(new HttpErrorResponse({ status: 403 }))).toContain('permission');
    expect(service.getMessage(new HttpErrorResponse({ status: 404 }))).toContain('could not be found');
    expect(service.getMessage(new HttpErrorResponse({ status: 401 }))).toContain('session has expired');
  });

  it('uses caller fallback for unrecognized errors', () => {
    expect(service.getMessage(new Error('boom'), 'Custom fallback')).toBe('Custom fallback');
  });

  it('exposes status helpers', () => {
    const forbidden = new HttpErrorResponse({ status: 403 });
    expect(service.isForbidden(forbidden)).toBeTrue();
    expect(service.isNotFound(forbidden)).toBeFalse();
    expect(service.getStatus(forbidden)).toBe(403);
  });
});
