import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import type { AppNotification } from '../../core/notifications/notification.model';
import { Icon, type IconName } from '../icon/icon';

/** Au-delà, le message est tronqué et la notification devient dépliable. */
export const MESSAGE_MAX_LENGTH = 140;

const ICONS: Record<AppNotification['kind'], IconName> = {
  success: 'check',
  error: 'alert',
  warning: 'warning',
  info: 'info',
};

@Component({
  selector: 'app-notification-toast',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.data-kind]': 'notification().kind',
    '[attr.role]': "notification().kind === 'error' ? 'alert' : 'status'",
    '[class.is-paused]': 'paused()',
    '[style.--duration.ms]': 'notification().duration',
    '(mouseenter)': 'pause()',
    '(mouseleave)': 'resume()',
    '(focusin)': 'pause()',
    '(focusout)': 'resume()',
  },
  templateUrl: './notification-toast.html',
  styleUrl: './notification-toast.scss',
})
export class NotificationToast {
  readonly notification = input.required<AppNotification>();
  readonly dismiss = output<void>();

  protected readonly expanded = signal(false);
  protected readonly paused = signal(false);

  protected readonly icon = computed(() => ICONS[this.notification().kind]);
  protected readonly isLong = computed(
    () => this.notification().message.length > MESSAGE_MAX_LENGTH,
  );
  protected readonly expandable = computed(() => this.isLong() || !!this.notification().details);
  protected readonly shortMessage = computed(() => {
    const { message } = this.notification();
    return this.isLong() ? message.slice(0, MESSAGE_MAX_LENGTH).trimEnd() + '…' : message;
  });
  protected readonly detailsId = computed(() => `notification-details-${this.notification().id}`);

  private timer: ReturnType<typeof setTimeout> | undefined;
  private remaining = 0;
  private startedAt = 0;

  constructor() {
    // (Re)lance le compte à rebours à l'arrivée et à chaque répétition de la même notification.
    effect(() => {
      this.notification().count;
      untracked(() => this.restart());
    });
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  protected pause(): void {
    if (this.paused()) return;
    this.paused.set(true);
    clearTimeout(this.timer);
    this.remaining -= Date.now() - this.startedAt;
  }

  protected resume(): void {
    if (!this.paused()) return;
    this.paused.set(false);
    this.schedule();
  }

  protected toggle(): void {
    this.expanded.update((v) => !v);
  }

  private restart(): void {
    clearTimeout(this.timer);
    this.remaining = this.notification().duration;
    if (!this.paused()) this.schedule();
  }

  private schedule(): void {
    if (this.notification().duration <= 0) return;
    this.startedAt = Date.now();
    this.timer = setTimeout(() => this.dismiss.emit(), Math.max(this.remaining, 0));
  }
}
