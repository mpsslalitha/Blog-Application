import { Injectable, signal } from '@angular/core';

export type NotificationType = 'success' | 'error' | 'info' | 'warning';

export interface AppNotification {
  id: number;
  type: NotificationType;
  message: string;
  durationMs: number;
}

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private nextId = 1;
  readonly notifications = signal<AppNotification[]>([]);

  success(message: string, durationMs = 3500): void {
    this.push('success', message, durationMs);
  }

  error(message: string, durationMs = 5000): void {
    this.push('error', message, durationMs);
  }

  info(message: string, durationMs = 3500): void {
    this.push('info', message, durationMs);
  }

  warning(message: string, durationMs = 4000): void {
    this.push('warning', message, durationMs);
  }

  dismiss(id: number): void {
    this.notifications.update((items) => items.filter((item) => item.id !== id));
  }

  private push(type: NotificationType, message: string, durationMs: number): void {
    const notification: AppNotification = {
      id: this.nextId++,
      type,
      message,
      durationMs,
    };

    this.notifications.update((items) => [...items, notification]);

    window.setTimeout(() => this.dismiss(notification.id), durationMs);
  }
}
