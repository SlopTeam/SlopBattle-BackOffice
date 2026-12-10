import { afterEach, beforeEach, vi } from 'vitest';

/** Octets d'en-tête PNG : assez pour que l'API mockée stocke une data URL image/png. */
const PNG_BYTES = new Uint8Array([0x89, 0x50, 0x4e, 0x47]);

/**
 * jsdom ne décode pas les images et n'a pas de canvas 2D : à appeler dans un describe, remplace
 * createImageBitmap (image de 1236 × 800) et le canvas (contexte factice, toBlob en PNG) le temps
 * de chaque test.
 */
export function useImageCropStubs() {
  const stubs = {
    decode: vi.fn(),
    drawImage: vi.fn(),
    exported: [] as { width: number; height: number; type?: string }[],
  };

  beforeEach(() => {
    stubs.decode = vi.fn(async () => ({ width: 1236, height: 800, close: vi.fn() }));
    stubs.drawImage = vi.fn();
    stubs.exported = [];
    vi.stubGlobal('createImageBitmap', stubs.decode);

    // Toute méthode du contexte est une fonction vide, sauf drawImage qu'on observe.
    const context = new Proxy({ drawImage: stubs.drawImage } as Record<PropertyKey, unknown>, {
      get: (target, key) => (key in target ? target[key] : (target[key] = vi.fn())),
    });
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      context as unknown as CanvasRenderingContext2D,
    );
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(function (
      this: HTMLCanvasElement,
      callback: BlobCallback,
      type?: string,
    ) {
      stubs.exported.push({ width: this.width, height: this.height, type });
      callback(new Blob([PNG_BYTES], { type: type ?? 'image/png' }));
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  return stubs;
}
