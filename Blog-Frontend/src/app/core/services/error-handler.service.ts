import { HttpErrorResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { ApiError } from '../models/api-error.model';

@Injectable({ providedIn: 'root' })
export class ErrorHandlerService {
  getMessage(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
    if (!(error instanceof HttpErrorResponse)) {
      return fallback;
    }

    if (error.status === 0) {
      return 'Unable to reach the server. Check your connection and try again.';
    }

    const apiError = this.asApiError(error.error);
    if (apiError?.message) {
      return apiError.message;
    }

    if (typeof error.error === 'string' && error.error.trim()) {
      return error.error;
    }

    switch (error.status) {
      case 400:
        return 'Please check your input and try again.';
      case 401:
        return 'Your session has expired. Please sign in again.';
      case 403:
        return "You don't have permission to perform this action.";
      case 404:
        return 'The requested resource could not be found.';
      case 409:
        return 'This resource already exists.';
      case 500:
      case 502:
      case 503:
        return 'Something went wrong. Please try again.';
      default:
        return fallback;
    }
  }

  getStatus(error: unknown): number | null {
    return error instanceof HttpErrorResponse ? error.status : null;
  }

  isForbidden(error: unknown): boolean {
    return this.getStatus(error) === 403;
  }

  isNotFound(error: unknown): boolean {
    return this.getStatus(error) === 404;
  }

  private asApiError(payload: unknown): ApiError | null {
    if (!payload || typeof payload !== 'object') {
      return null;
    }

    const candidate = payload as Partial<ApiError>;
    if (typeof candidate.message === 'string') {
      return {
        status: typeof candidate.status === 'number' ? candidate.status : 0,
        message: candidate.message,
        timestamp: typeof candidate.timestamp === 'string' ? candidate.timestamp : '',
      };
    }

    return null;
  }
}
