import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  effect,
  inject,
  viewChild,
} from '@angular/core';
import { NotificationService } from '../../core/notifications/notification.service';
import { NotificationToast } from './notification-toast';

/** Pile de notifications, affichée une seule fois à la racine de l'app. */
@Component({
  selector: 'app-notifications',
  imports: [NotificationToast],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section #stack class="stack" popover="manual" aria-label="Notifications" aria-live="polite">
      @for (notification of service.notifications(); track notification.id) {
        <app-notification-toast
          class="slot"
          animate.enter="toast-enter"
          animate.leave="toast-leave"
          [notification]="notification"
          (dismiss)="service.dismiss(notification.id)"
        />
      }
    </section>
  `,
  styles: `
    .stack {
      position: fixed;
      inset: auto 20px 20px auto;
      z-index: 50;
      margin: 0;
      padding: 0;
      border: 0;
      background: transparent;
      color: inherit;
      overflow: visible;
      display: flex;
      flex-direction: column;
      width: min(400px, calc(100vw - 32px));
      pointer-events: none;
    }

    .slot {
      padding-top: 10px;
    }

    /* La hauteur se replie aussi pendant l'animation, pour que la pile glisse sans à-coup */
    .toast-enter,
    .toast-leave {
      overflow: hidden;
    }

    .toast-enter {
      animation: toast-in 0.45s cubic-bezier(0.22, 1.2, 0.36, 1) both;
    }

    .toast-leave {
      animation: toast-out 0.35s cubic-bezier(0.55, 0, 1, 0.45) both;
    }

    @keyframes toast-in {
      from {
        max-height: 0;
        padding-top: 0;
        opacity: 0;
        transform: translateX(48px) scale(0.92);
      }
      to {
        max-height: 240px;
      }
    }

    @keyframes toast-out {
      from {
        max-height: 400px;
      }
      to {
        max-height: 0;
        padding-top: 0;
        opacity: 0;
        transform: translateX(110%) scale(0.95);
      }
    }

    @media (max-width: 600px) {
      .stack {
        right: 16px;
        bottom: 16px;
      }
    }
  `,
})
export class Notifications {
  protected readonly service = inject(NotificationService);
  private readonly stack = viewChild.required<ElementRef<HTMLElement>>('stack');

  constructor() {
    // La pile vit dans le top layer (popover) pour rester visible au-dessus des <dialog> modaux.
    // On la réaffiche à chaque nouvelle notification pour repasser devant une modale ouverte entre-temps.
    effect(() => {
      const count = this.service.notifications().length;
      const stack = this.stack().nativeElement;
      if (typeof stack.showPopover !== 'function') return;
      if (stack.matches(':popover-open')) stack.hidePopover();
      if (count) stack.showPopover();
    });
  }
}
