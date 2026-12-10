import {
  CROP_OUTPUT,
  INITIAL_CROP,
  MAX_TILT,
  MAX_ZOOM,
  clampCrop,
  cropAngle,
  cropScale,
  drawCrop,
  minScale,
  panCrop,
  toFrame,
  type Crop,
  type Size,
} from './crop-geometry';

const LANDSCAPE: Size = { width: 1236, height: 800 }; // exactement 2× le cadre
const PORTRAIT: Size = { width: 1000, height: 2000 };

/** Point de l'image (depuis son centre) qui se trouve au point (fx, fy) du cadre (depuis son centre). */
function toImage(image: Size, crop: Crop, fx: number, fy: number) {
  const angle = cropAngle(crop);
  const scale = cropScale(image, CROP_OUTPUT, crop);
  return {
    x: crop.x + (fx * Math.cos(angle) + fy * Math.sin(angle)) / scale,
    y: crop.y + (-fx * Math.sin(angle) + fy * Math.cos(angle)) / scale,
  };
}

/** Les quatre coins du cadre tombent dans l'image : aucun bord vide. */
function expectFrameCovered(image: Size, crop: Crop): void {
  const halfW = CROP_OUTPUT.width / 2;
  const halfH = CROP_OUTPUT.height / 2;
  for (const [fx, fy] of [
    [-halfW, -halfH],
    [halfW, -halfH],
    [halfW, halfH],
    [-halfW, halfH],
  ]) {
    const point = toImage(image, crop, fx, fy);
    expect(Math.abs(point.x)).toBeLessThanOrEqual(image.width / 2 + 1e-6);
    expect(Math.abs(point.y)).toBeLessThanOrEqual(image.height / 2 + 1e-6);
  }
}

describe('crop geometry', () => {
  it('covers the frame at the minimal zoom, with one pixel of margin', () => {
    // 1236 × 800 dans 620 × 402 (cadre + marge) : c'est la hauteur qui limite
    expect(minScale(LANDSCAPE, CROP_OUTPUT, 0)).toBeCloseTo(402 / 800);
    expect(minScale(PORTRAIT, CROP_OUTPUT, 0)).toBeCloseTo(620 / 1000);
  });

  it('swaps the sides of the frame on a quarter turn', () => {
    // 402 de large sur 1000, 620 de haut sur 2000 : c'est désormais la largeur qui limite
    expect(minScale(PORTRAIT, CROP_OUTPUT, Math.PI / 2)).toBeCloseTo(402 / 1000);
  });

  it('needs more zoom to cover the frame once tilted', () => {
    const straight = minScale(LANDSCAPE, CROP_OUTPUT, 0);
    const tilted = minScale(LANDSCAPE, CROP_OUTPUT, cropAngle({ ...INITIAL_CROP, tilt: 20 }));
    expect(tilted).toBeGreaterThan(straight);
  });

  it('keeps zoom, tilt and quarter turns within their limits', () => {
    const clamp = (crop: Partial<Crop>) =>
      clampCrop(LANDSCAPE, CROP_OUTPUT, { ...INITIAL_CROP, ...crop });
    expect(clamp({ zoom: 0.2 }).zoom).toBe(1);
    expect(clamp({ zoom: 9 }).zoom).toBe(MAX_ZOOM);
    expect(clamp({ tilt: 80 }).tilt).toBe(MAX_TILT);
    expect(clamp({ tilt: -80 }).tilt).toBe(-MAX_TILT);
    expect(clamp({ quarter: -1 }).quarter).toBe(3);
    expect(clamp({ quarter: 5 }).quarter).toBe(1);
  });

  it('centres an image that only just covers the frame', () => {
    const crop = clampCrop(LANDSCAPE, CROP_OUTPUT, { ...INITIAL_CROP, x: 300, y: -300 });
    // à l'échelle 402 / 800, le cadre (620 avec la marge) laisse à peine 1 px de jeu en largeur
    expect(crop.x).toBeCloseTo(1236 / 2 - 620 / (2 * (402 / 800)));
    expect(crop.y).toBeCloseTo(0);
  });

  it('never uncovers the frame, whatever the zoom, angle and position', () => {
    for (const image of [LANDSCAPE, PORTRAIT, { width: 640, height: 640 }]) {
      for (const zoom of [1, 1.7, MAX_ZOOM]) {
        for (const quarter of [0, 1, 2, 3]) {
          for (const tilt of [-MAX_TILT, -12, 0, 7, MAX_TILT]) {
            for (const [x, y] of [
              [1e6, 1e6],
              [-1e6, 1e6],
              [1e6, -1e6],
              [-1e6, -1e6],
              [0, 0],
            ]) {
              expectFrameCovered(
                image,
                clampCrop(image, CROP_OUTPUT, { zoom, quarter, tilt, x, y }),
              );
            }
          }
        }
      }
    }
  });

  it('moves the image with the pointer, in screen axes even when rotated', () => {
    for (const quarter of [0, 1, 2, 3]) {
      const crop = clampCrop(LANDSCAPE, CROP_OUTPUT, {
        ...INITIAL_CROP,
        zoom: MAX_ZOOM,
        quarter,
        tilt: 10,
      });
      const moved = panCrop(LANDSCAPE, CROP_OUTPUT, crop, 40, -25);
      // le point qui était au centre du cadre a suivi le glissement
      const point = toFrame(LANDSCAPE, CROP_OUTPUT, moved, crop.x, crop.y);
      expect(point.x).toBeCloseTo(40);
      expect(point.y).toBeCloseTo(-25);
    }
  });

  it('stops the drag at the edge of the image', () => {
    const crop = panCrop(LANDSCAPE, CROP_OUTPUT, { ...INITIAL_CROP, zoom: 2 }, -1e5, 0);
    expectFrameCovered(LANDSCAPE, crop);
    expect(crop.x).toBeGreaterThan(0);
  });

  it('draws with the same rotation, scale and offset as the geometry', () => {
    const calls: unknown[][] = [];
    const record =
      (name: string) =>
      (...args: unknown[]) =>
        calls.push([name, ...args]);
    const context = {
      save: record('save'),
      restore: record('restore'),
      rotate: record('rotate'),
      scale: record('scale'),
      drawImage: record('drawImage'),
    } as unknown as CanvasRenderingContext2D;
    const crop: Crop = { zoom: 2, quarter: 1, tilt: 0, x: 10, y: -5 };
    const source = {} as CanvasImageSource;

    drawCrop(context, source, LANDSCAPE, CROP_OUTPUT, crop);

    const scale = cropScale(LANDSCAPE, CROP_OUTPUT, crop);
    expect(calls).toEqual([
      ['save'],
      ['rotate', Math.PI / 2],
      ['scale', scale, scale],
      ['drawImage', source, -618 - 10, -400 + 5],
      ['restore'],
    ]);
  });
});
