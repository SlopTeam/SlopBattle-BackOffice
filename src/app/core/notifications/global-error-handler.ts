import { ErrorHandler, inject, Injectable } from '@angular/core';
import { NotificationService } from './notification.service';

/** Toute exception non gérée du BO finit en notification (et toujours dans la console). */
@Injectable()
export class GlobalErrorHandler extends ErrorHandler {
  private readonly notifications = inject(NotificationService);

  override handleError(error: unknown): void {
    super.handleError(error);
    this.notifications.fromError(error);
  }
}
