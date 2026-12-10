import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ImageCropDialog } from './image-crop-dialog';
import { useImageCropStubs } from './image-crop.testing';

describe('ImageCropDialog', () => {
  const stubs = useImageCropStubs();
  const file = new File([new Uint8Array(3 * 1024 * 1024)], 'photo.jpg', { type: 'image/jpeg' });

  let fixture: ComponentFixture<ImageCropDialog>;
  let host: HTMLElement;
  let cropped: File[];
  let closed: number;

  const dialog = () => host.querySelector('dialog')!;
  const stage = () => host.querySelector<HTMLCanvasElement>('canvas')!;
  const buttonByText = (text: string) =>
    [...host.querySelectorAll('button')].find((b) => b.textContent?.includes(text))!;
  const button = (label: string) =>
    host.querySelector<HTMLButtonElement>(`[aria-label="${label}"]`)!;
  const values = () =>
    [...host.querySelectorAll('.control__value')].map((v) => v.textContent!.trim());
  /** Décalage horizontal du dernier dessin de l'image : il suit le déplacement. */
  const drawnX = () => stubs.drawImage.mock.lastCall![1] as number;

  async function settle(predicate: () => boolean): Promise<void> {
    await vi.waitFor(
      () => {
        fixture.detectChanges();
        if (!predicate()) throw new Error('pas encore');
      },
      { timeout: 3000, interval: 20 },
    );
  }

  async function open(): Promise<void> {
    fixture = TestBed.createComponent(ImageCropDialog);
    host = fixture.nativeElement;
    fixture.componentRef.setInput('file', file);
    fixture.componentInstance.cropped.subscribe((result) => cropped.push(result));
    fixture.componentInstance.closed.subscribe(() => closed++);
    await settle(() => !buttonByText('Valider').disabled);
  }

  function key(name: string): KeyboardEvent {
    const event = new KeyboardEvent('keydown', { key: name, cancelable: true });
    stage().dispatchEvent(event);
    fixture.detectChanges();
    return event;
  }

  function slide(index: number, value: number): void {
    const input = host.querySelectorAll<HTMLInputElement>('input[type="range"]')[index];
    input.value = String(value);
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  }

  /** jsdom n'a pas PointerEvent : un MouseEvent du même type, avec son pointerId, suffit au composant. */
  function pointer(type: string, id: number, x: number, y = 190): void {
    const event = new MouseEvent(type, { clientX: x, clientY: y, bubbles: true });
    Object.defineProperty(event, 'pointerId', { value: id });
    stage().dispatchEvent(event);
    fixture.detectChanges();
  }

  beforeAll(() => {
    // jsdom n'implémente pas les modales natives.
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
      this.open = true;
    };
    HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
      this.open = false;
    };
  });

  beforeEach(() => {
    cropped = [];
    closed = 0;
  });

  it('opens as a modal on the decoded image, oriented like the photo', async () => {
    await open();
    expect(dialog().open).toBe(true);
    expect(stubs.decode).toHaveBeenCalledWith(file, { imageOrientation: 'from-image' });
    expect(stage().hasAttribute('autofocus')).toBe(true);
    expect(values()).toEqual(['100 %', '0°']);
  });

  it('exports the framed image at 618 × 400 in the source format, then closes', async () => {
    await open();
    buttonByText('Valider').click();
    await settle(() => cropped.length === 1);

    expect(stubs.exported).toEqual([{ width: 618, height: 400, type: 'image/jpeg' }]);
    expect(cropped[0].name).toBe('photo.jpg');
    expect(cropped[0].type).toBe('image/jpeg');
    expect(dialog().open).toBe(false);
    expect(closed).toBe(0);
  });

  it('zooms with + and −, within 100 % and 400 %, and moves with the arrows', async () => {
    await open();
    expect(key('+').defaultPrevented).toBe(true);
    expect(values()[0]).toBe('110 %');
    for (let i = 0; i < 30; i++) key('+');
    expect(values()[0]).toBe('400 %');
    for (let i = 0; i < 30; i++) key('-');
    expect(values()[0]).toBe('100 %');

    key('+');
    const before = drawnX();
    key('ArrowRight');
    expect(drawnX()).toBeGreaterThan(before); // l'image part vers la droite
    expect(key('a').defaultPrevented).toBe(false);
  });

  it('zooms with the wheel and the slider, tilts, turns, and resets', async () => {
    await open();
    const wheel = new WheelEvent('wheel', { deltaY: -100, cancelable: true });
    stage().dispatchEvent(wheel);
    fixture.detectChanges();
    expect(wheel.defaultPrevented).toBe(true); // la modale ne défile pas
    expect(values()[0]).toBe('122 %');

    slide(0, 3);
    slide(1, 20);
    expect(values()).toEqual(['300 %', '20°']);
    slide(1, 90);
    expect(values()[1]).toBe('45°');

    button('Pivoter de 90° vers la droite').click();
    button('Pivoter de 90° vers la gauche').click();
    buttonByText('Réinitialiser').click();
    fixture.detectChanges();
    expect(values()).toEqual(['100 %', '0°']);
  });

  it('drags the image with one pointer and zooms with two', async () => {
    await open();
    vi.spyOn(stage(), 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 600, 380));
    stage().setPointerCapture = vi.fn();
    slide(0, 2);

    const before = drawnX();
    pointer('pointerdown', 1, 300);
    pointer('pointermove', 1, 330);
    pointer('pointerup', 1, 330);
    expect(drawnX()).toBeGreaterThan(before);

    // les doigts passent de 100 à 200 unités d'écart : le zoom double
    pointer('pointerdown', 1, 250);
    pointer('pointerdown', 2, 350);
    pointer('pointermove', 2, 450);
    expect(values()[0]).toBe('400 %');
  });

  it('closes without exporting, from Annuler or Escape', async () => {
    await open();
    buttonByText('Annuler').click();
    expect(dialog().open).toBe(false);

    const escape = new Event('cancel', { cancelable: true });
    dialog().dispatchEvent(escape);
    expect(escape.defaultPrevented).toBe(true);
    expect(closed).toBe(2);
    expect(cropped).toEqual([]);
    expect(stubs.exported).toEqual([]);
  });

  it('says when the file cannot be read, and only lets it be cancelled', async () => {
    stubs.decode.mockRejectedValue(new Error('corrupt'));
    fixture = TestBed.createComponent(ImageCropDialog);
    host = fixture.nativeElement;
    fixture.componentRef.setInput('file', file);
    await settle(() => host.textContent!.includes('Impossible de lire cette image.'));
    expect(buttonByText('Valider').disabled).toBe(true);
    expect(stage()).toBeNull();
  });
});
