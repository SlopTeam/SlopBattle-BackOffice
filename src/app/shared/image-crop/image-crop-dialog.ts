import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { Icon } from '../icon/icon';
import {
  CROP_OUTPUT,
  INITIAL_CROP,
  MAX_TILT,
  MAX_ZOOM,
  clampCrop,
  drawCrop,
  exportCrop,
  panCrop,
  type Crop,
  type Size,
} from './crop-geometry';

/** Zone de travail (unités CSS) : le cadre au centre, à 75 % de sa taille produite, et l'image qui en déborde. */
const STAGE: Size = { width: 600, height: 380 };
const FRAME_SCALE = 0.75;
const FRAME = {
  width: CROP_OUTPUT.width * FRAME_SCALE,
  height: CROP_OUTPUT.height * FRAME_SCALE,
};

const KEY_STEP = 10; // pixels du cadre par flèche, 5 fois plus avec Maj
const ZOOM_STEP = 1.1;

/**
 * Éditeur de cadrage, dans un <dialog> natif ouvert dès son affichage : zoom, déplacement,
 * inclinaison et quarts de tour, au pointeur, au doigt et au clavier. Émet l'image cadrée
 * (618 × 400, format d'origine) sur (cropped) ; (closed) sur Annuler / Échap. Le <dialog> est déjà
 * fermé quand l'un des deux part : le parent peut rendre le focus tout de suite.
 */
@Component({
  selector: 'app-image-crop-dialog',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './image-crop-dialog.html',
  styleUrl: './image-crop-dialog.scss',
})
export class ImageCropDialog {
  /** Fichier choisi par l'admin, déjà vérifié (format, 10 Mo). */
  readonly file = input.required<File>();

  readonly cropped = output<File>();
  readonly closed = output();

  protected readonly maxZoom = MAX_ZOOM;
  protected readonly maxTilt = MAX_TILT;
  /** Taille du canvas en pixels réels : net sur les écrans haute densité. */
  protected readonly density = window.devicePixelRatio || 1;
  protected readonly stageSize = STAGE;

  private readonly bitmap = signal<ImageBitmap | undefined>(undefined);
  protected readonly status = signal<'loading' | 'ready' | 'unreadable'>('loading');
  protected readonly exporting = signal(false);
  protected readonly exportFailed = signal(false);
  protected readonly crop = signal<Crop>(INITIAL_CROP);
  protected readonly dragging = signal(false);
  protected readonly zoomLabel = computed(() => `${Math.round(this.crop().zoom * 100)} %`);

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly stage = viewChild<ElementRef<HTMLCanvasElement>>('stage');

  /** Pointeurs posés sur l'image (souris, doigts) et leur dernière position, en unités de la zone. */
  private readonly pointers = new Map<number, { x: number; y: number }>();

  constructor() {
    afterNextRender(() => {
      this.dialog().nativeElement.showModal();
      void this.load();
    });
    effect(() => this.render());
    inject(DestroyRef).onDestroy(() => this.bitmap()?.close());
  }

  protected setZoom(event: Event): void {
    this.update({ ...this.crop(), zoom: (event.target as HTMLInputElement).valueAsNumber });
  }

  protected setTilt(event: Event): void {
    this.update({ ...this.crop(), tilt: (event.target as HTMLInputElement).valueAsNumber });
  }

  /** Quart de tour : -1 vers la gauche, 1 vers la droite. */
  protected rotate(direction: -1 | 1): void {
    this.update({ ...this.crop(), quarter: this.crop().quarter + direction });
  }

  protected reset(): void {
    this.update(INITIAL_CROP);
  }

  protected onPointerDown(event: PointerEvent): void {
    (event.target as HTMLElement).setPointerCapture(event.pointerId);
    this.pointers.set(event.pointerId, this.stagePoint(event));
    this.dragging.set(true);
  }

  /** Un pointeur fait glisser l'image ; deux doigts zooment selon leur écartement. */
  protected onPointerMove(event: PointerEvent): void {
    const previous = this.pointers.get(event.pointerId);
    if (!previous) return;
    const current = this.stagePoint(event);

    if (this.pointers.size === 1) {
      this.pan((current.x - previous.x) / FRAME_SCALE, (current.y - previous.y) / FRAME_SCALE);
    } else {
      const other = [...this.pointers].find(([id]) => id !== event.pointerId)![1];
      const before = Math.hypot(previous.x - other.x, previous.y - other.y);
      const after = Math.hypot(current.x - other.x, current.y - other.y);
      if (before > 0) this.zoomBy(after / before);
    }
    this.pointers.set(event.pointerId, current);
  }

  protected onPointerUp(event: PointerEvent): void {
    this.pointers.delete(event.pointerId);
    this.dragging.set(this.pointers.size > 0);
  }

  protected onWheel(event: WheelEvent): void {
    event.preventDefault(); // la molette zoome au lieu de faire défiler la modale
    this.zoomBy(Math.exp(-event.deltaY * 0.002));
  }

  protected onKeydown(event: KeyboardEvent): void {
    const step = event.shiftKey ? KEY_STEP * 5 : KEY_STEP;
    switch (event.key) {
      case 'ArrowLeft':
        this.pan(-step, 0);
        break;
      case 'ArrowRight':
        this.pan(step, 0);
        break;
      case 'ArrowUp':
        this.pan(0, -step);
        break;
      case 'ArrowDown':
        this.pan(0, step);
        break;
      case '+':
      case '=':
        this.zoomBy(ZOOM_STEP);
        break;
      case '-':
        this.zoomBy(1 / ZOOM_STEP);
        break;
      default:
        return;
    }
    event.preventDefault();
  }

  protected async validate(): Promise<void> {
    const bitmap = this.bitmap();
    if (!bitmap || this.exporting()) return;

    this.exporting.set(true);
    this.exportFailed.set(false);
    try {
      const file = this.file();
      const blob = await exportCrop(bitmap, bitmap, this.crop(), file.type);
      this.dialog().nativeElement.close();
      // Le navigateur peut retomber sur du PNG s'il ne sait pas encoder le format d'origine.
      this.cropped.emit(new File([blob], file.name, { type: blob.type || file.type }));
    } catch {
      this.exportFailed.set(true);
    } finally {
      this.exporting.set(false);
    }
  }

  protected close(): void {
    this.dialog().nativeElement.close();
    this.closed.emit();
  }

  /** Échap ferme comme Annuler, sans toucher au <dialog> parent. */
  protected onCancel(event: Event): void {
    event.preventDefault();
    this.close();
  }

  /** Décode le fichier en tenant compte de son orientation EXIF (photos de téléphone). */
  private async load(): Promise<void> {
    try {
      this.bitmap.set(await createImageBitmap(this.file(), { imageOrientation: 'from-image' }));
      this.status.set('ready');
    } catch {
      this.status.set('unreadable');
    }
  }

  private update(crop: Crop): void {
    const bitmap = this.bitmap();
    if (bitmap) this.crop.set(clampCrop(bitmap, CROP_OUTPUT, crop));
  }

  private pan(dx: number, dy: number): void {
    const bitmap = this.bitmap();
    if (bitmap) this.crop.set(panCrop(bitmap, CROP_OUTPUT, this.crop(), dx, dy));
  }

  private zoomBy(factor: number): void {
    this.update({ ...this.crop(), zoom: this.crop().zoom * factor });
  }

  /** Position d'un pointeur dans la zone de travail, quelle que soit la taille affichée du canvas. */
  private stagePoint(event: PointerEvent): { x: number; y: number } {
    const rect = (event.target as HTMLElement).getBoundingClientRect();
    const ratio = STAGE.width / rect.width;
    return { x: (event.clientX - rect.left) * ratio, y: (event.clientY - rect.top) * ratio };
  }

  /** Redessine la zone : l'image cadrée, l'extérieur du cadre assombri, le contour du cadre. */
  private render(): void {
    const canvas = this.stage()?.nativeElement;
    const bitmap = this.bitmap();
    const crop = this.crop();
    const context = canvas?.getContext('2d');
    if (!canvas || !bitmap || !context) return;

    context.setTransform(this.density, 0, 0, this.density, 0, 0);
    context.clearRect(0, 0, STAGE.width, STAGE.height);
    context.imageSmoothingQuality = 'high';

    context.save();
    context.translate(STAGE.width / 2, STAGE.height / 2);
    context.scale(FRAME_SCALE, FRAME_SCALE);
    drawCrop(context, bitmap, bitmap, CROP_OUTPUT, crop);
    context.restore();

    const left = (STAGE.width - FRAME.width) / 2;
    const top = (STAGE.height - FRAME.height) / 2;
    context.fillStyle = 'rgb(11 13 18 / 0.6)';
    context.beginPath();
    context.rect(0, 0, STAGE.width, STAGE.height);
    context.rect(left, top, FRAME.width, FRAME.height);
    context.fill('evenodd');
    context.strokeStyle = '#fff';
    context.lineWidth = 2;
    context.strokeRect(left, top, FRAME.width, FRAME.height);
  }
}
