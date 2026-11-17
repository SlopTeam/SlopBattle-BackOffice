import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  input,
  output,
  viewChild,
} from '@angular/core';
import { Icon } from '../icon/icon';

/**
 * Demande de confirmation dans un <dialog> natif, ouvert dès son affichage.
 * Le parent le monte avec un @if et le retire sur (confirmed) / (cancelled).
 */
@Component({
  selector: 'app-confirm-dialog',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dialog
      #dialog
      class="dialog dialog--small"
      aria-labelledby="confirm-title"
      aria-describedby="confirm-message"
      (cancel)="onCancel($event)"
    >
      <div class="dialog__body">
        <span class="danger-icon"><app-icon name="warning" [size]="22" /></span>
        <div>
          <h2 id="confirm-title">{{ heading() }}</h2>
          <p id="confirm-message">{{ message() }}</p>
        </div>
      </div>
      <footer class="dialog__actions">
        <button
          type="button"
          class="btn btn--secondary"
          [disabled]="busy()"
          (click)="cancelled.emit()"
        >
          Annuler
        </button>
        <button
          type="button"
          class="btn btn--danger"
          [disabled]="busy()"
          (click)="confirmed.emit()"
        >
          @if (busy()) {
            <app-icon name="refresh" [size]="16" class="spin" />
          }
          {{ confirmLabel() }}
        </button>
      </footer>
    </dialog>
  `,
  styles: `
    .dialog__body {
      display: flex;
      gap: 16px;
      padding: 24px;
    }
    h2 {
      font-size: 18px;
    }
    p {
      margin-top: 6px;
      color: var(--color-gray-600);
    }
    .danger-icon {
      display: grid;
      place-items: center;
      flex-shrink: 0;
      width: 44px;
      height: 44px;
      border-radius: 50%;
      background: var(--color-danger-bg);
      color: var(--color-danger-text);
    }
  `,
})
export class ConfirmDialog {
  readonly heading = input.required<string>();
  readonly message = input.required<string>();
  readonly confirmLabel = input('Confirmer');
  readonly busy = input(false);

  readonly confirmed = output();
  readonly cancelled = output();

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    afterNextRender(() => this.dialog().nativeElement.showModal());
  }

  /** Échap : on laisse le parent décider (et on ignore pendant l'action). */
  protected onCancel(event: Event): void {
    event.preventDefault();
    if (!this.busy()) this.cancelled.emit();
  }
}
