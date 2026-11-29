import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { AiRequest, AiResponse } from '../models/ai.model';

@Injectable({ providedIn: 'root' })
export class AiService {
  private readonly http = inject(HttpClient);

  generate(request: AiRequest): Observable<AiResponse> {
    return this.http.post<AiResponse>(`${environment.apiBaseUrl}/ai/generate`, request);
  }
}
