import { Injectable, signal } from '@angular/core';
import { describeError } from './describe-error';
import type { AppNotification, NotificationInput, NotificationKind } from './notification.model';

const DEFAULT_DURATION: Record<NotificationKind, number> = {
  success: 4000,
  info: 5000,
  warning: 7000,
  error: 8000,
};

const MAX_VISIBLE = 5;

/** File des notifications affichées par <app-notifications>. */
@Injectable({ providedIn: 'root' })
export class NotificationService {
  private nextId = 1;
  private readonly items = signal<AppNotification[]>([]);
  readonly notifications = this.items.asReadonly();

  show(input: NotificationInput): number {
    const message = input.message ?? '';
    const details = input.details ?? '';

    // Même notification encore affichée : on l'incrémente au lieu d'empiler un doublon.
    const duplicate = this.items().find(
      (n) => n.kind === input.kind && n.title === input.title && n.message === message,
    );
    if (duplicate) {
      this.items.update((list) =>
        list.map((n) => (n.id === duplicate.id ? { ...n, count: n.count + 1, details } : n)),
      );
      return duplicate.id;
    }

    const notification: AppNotification = {
      id: this.nextId++,
      kind: input.kind,
      title: input.title,
      message,
      details,
      duration: input.duration ?? DEFAULT_DURATION[input.kind],
      count: 1,
    };
    this.items.update((list) => [...list, notification].slice(-MAX_VISIBLE));
    return notification.id;
  }

  success(title: string, message?: string): number {
    return this.show({ kind: 'success', title, message });
  }

  info(title: string, message?: string): number {
    return this.show({ kind: 'info', title, message });
  }

  warning(title: string, message?: string, details?: string): number {
    return this.show({ kind: 'warning', title, message, details });
  }

  error(title: string, message?: string, details?: string): number {
    return this.show({ kind: 'error', title, message, details });
  }

  /** Affiche une erreur quelconque (Apollo, réseau, exception du BO). */
  fromError(error: unknown, operationName?: string): number {
    return this.show({ kind: 'error', ...describeError(error, operationName) });
  }

  dismiss(id: number): void {
    this.items.update((list) => list.filter((n) => n.id !== id));
  }

  clear(): void {
    this.items.set([]);
  }
}
