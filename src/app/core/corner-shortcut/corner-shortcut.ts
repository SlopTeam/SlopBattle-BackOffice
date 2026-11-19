import { DOCUMENT, DestroyRef, inject } from '@angular/core';

/** Côté de la zone carrée de déclenchement, dans le coin en haut à droite, en px */
export const CORNER_SIZE = 48;

/**
 * Appelle `onTrigger` quand la souris est dans le coin en haut à droite de la page avec Ctrl enfoncé,
 * dans n'importe quel ordre (arriver dans le coin avec Ctrl, ou appuyer sur Ctrl une fois dedans).
 * Une seule fois par geste : il faut sortir du coin ou relâcher Ctrl pour redéclencher.
 *
 * À appeler dans un contexte d'injection (constructeur d'un composant) : les écouteurs sont
 * retirés à la destruction de ce composant.
 */
export function cornerShortcut(onTrigger: () => void, size = CORNER_SIZE): void {
  const document = inject(DOCUMENT);

  // Dernière position connue du pointeur : hors écran jusqu'au premier mousemove
  let x = -1;
  let y = -1;
  let active = false;

  // clientWidth exclut la barre de défilement verticale, contrairement à innerWidth
  const inCorner = () => x >= document.documentElement.clientWidth - size && y >= 0 && y <= size;

  const update = (ctrl: boolean) => {
    const next = ctrl && inCorner();
    if (next && !active) onTrigger();
    active = next;
  };

  const onMouseMove = (event: MouseEvent) => {
    x = event.clientX;
    y = event.clientY;
    update(event.ctrlKey);
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Control') update(true);
  };
  const onKeyUp = (event: KeyboardEvent) => {
    if (event.key === 'Control') update(false);
  };

  document.addEventListener('mousemove', onMouseMove);
  document.addEventListener('keydown', onKeyDown);
  document.addEventListener('keyup', onKeyUp);

  inject(DestroyRef).onDestroy(() => {
    document.removeEventListener('mousemove', onMouseMove);
    document.removeEventListener('keydown', onKeyDown);
    document.removeEventListener('keyup', onKeyUp);
  });
}
