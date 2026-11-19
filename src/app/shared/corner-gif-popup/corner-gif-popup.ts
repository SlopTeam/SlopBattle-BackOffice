import { ChangeDetectionStrategy, Component, ElementRef, signal, viewChild } from '@angular/core';
import { cornerShortcut } from '../../core/corner-shortcut/corner-shortcut';
import { Icon } from '../icon/icon';

/** GIF servi depuis public/ */
export const GIF_URL = '/images/easter-egg.gif';

/**
 * Popup avec un GIF, ouverte par Ctrl + souris dans le coin en haut à droite.
 * Montée une seule fois à la racine de l'app, donc active sur toutes les pages.
 */
@Component({
  selector: 'app-corner-gif-popup',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <!-- showModal() gère le fond, Échap, le piège à focus et le focus initial (bouton fermer) -->
    <dialog
      #dialog
      class="dialog popup"
      aria-label="Surprise"
      (close)="open.set(false)"
      (click)="onDialogClick($event)"
    >
      <div class="popup__content">
        <button type="button" class="popup__close" aria-label="Fermer" (click)="close()">
          <app-icon name="close" [size]="16" />
        </button>
        <!-- Rendu seulement à l'ouverture : le GIF (2,7 Mo) n'est pas téléchargé avec la page -->
        @if (open()) {
          <img [src]="gifUrl" alt="" class="popup__gif" />
        }
      </div>
    </dialog>
  `,
  styles: `
    .popup {
      width: auto;
      max-width: min(480px, calc(100vw - 32px));
      /* Le navigateur met overflow: auto sur les <dialog> modaux, ce qui couperait le bouton fermer */
      overflow: visible;
    }

    .popup__content {
      position: relative;
      padding: 12px;
    }

    .popup__gif {
      display: block;
      max-width: 100%;
      max-height: 70vh;
      border-radius: var(--radius-md);
    }

    .popup__close {
      position: absolute;
      top: -12px;
      right: -12px;
      display: grid;
      place-items: center;
      width: 32px;
      height: 32px;
      padding: 0;
      border: 1px solid var(--color-gray-200);
      border-radius: 50%;
      background: var(--color-white);
      color: var(--color-gray-900);
      cursor: pointer;

      &:hover {
        background: var(--color-gray-50);
      }
    }
  `,
})
export class CornerGifPopup {
  protected readonly gifUrl = GIF_URL;
  protected readonly open = signal(false);

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    cornerShortcut(() => {
      const dialog = this.dialog().nativeElement;
      if (dialog.open) return;
      this.open.set(true);
      dialog.showModal();
    });
  }

  protected close(): void {
    this.dialog().nativeElement.close();
  }

  /** Le contenu remplit la boîte (pas de padding dessus) : un clic sur le <dialog> lui-même est un clic sur le fond. */
  protected onDialogClick(event: MouseEvent): void {
    if (event.target === this.dialog().nativeElement) this.close();
  }
}
