/** Calculs du recadrage, sans DOM : partagés par l'aperçu de l'éditeur et l'image produite. */

export interface Size {
  width: number;
  height: number;
}

/** Zone d'illustration de la carte en jeu (309 × 200, TcgCard.vue), produite en 2× pour les écrans haute densité. */
export const CROP_OUTPUT: Size = { width: 618, height: 400 };

export const MAX_ZOOM = 4;
export const MAX_TILT = 45;

/**
 * Un cadrage : l'image tourne de `quarter` quarts de tour plus `tilt` degrés, est agrandie de `zoom`
 * fois l'échelle minimale qui couvre le cadre, et son point (x, y) (en pixels de l'image, depuis son
 * centre) est au centre du cadre.
 */
export interface Crop {
  zoom: number;
  quarter: number;
  tilt: number;
  x: number;
  y: number;
}

/** Image centrée, zoom minimal, angle 0°. */
export const INITIAL_CROP: Crop = { zoom: 1, quarter: 0, tilt: 0, x: 0, y: 0 };

// Marge d'un pixel de chaque côté du cadre : le lissage du bord de l'image n'apparaît jamais dans l'image produite.
const BLEED = 2;

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

/** Angle total en radians, dans le sens horaire de l'écran. */
export function cropAngle({ quarter, tilt }: Crop): number {
  return ((quarter * 90 + tilt) * Math.PI) / 180;
}

/** Encombrement du cadre (avec sa marge) une fois ramené dans les axes de l'image tournée. */
function frameExtent(frame: Size, angle: number): Size {
  const cos = Math.abs(Math.cos(angle));
  const sin = Math.abs(Math.sin(angle));
  const width = frame.width + BLEED;
  const height = frame.height + BLEED;
  return { width: width * cos + height * sin, height: width * sin + height * cos };
}

/** Plus petite échelle à laquelle l'image, tournée de `angle`, couvre tout le cadre. */
export function minScale(image: Size, frame: Size, angle: number): number {
  const extent = frameExtent(frame, angle);
  return Math.max(extent.width / image.width, extent.height / image.height);
}

/** Pixels du cadre par pixel de l'image. */
export function cropScale(image: Size, frame: Size, crop: Crop): number {
  return minScale(image, frame, cropAngle(crop)) * crop.zoom;
}

/**
 * Ramène un cadrage dans ses limites : zoom de 1 à 4, inclinaison de ±45°, quart de tour de 0 à 3,
 * et position telle que le cadre reste entièrement couvert par l'image.
 */
export function clampCrop(image: Size, frame: Size, crop: Crop): Crop {
  const zoom = clamp(crop.zoom, 1, MAX_ZOOM);
  const tilt = clamp(crop.tilt, -MAX_TILT, MAX_TILT);
  const quarter = ((crop.quarter % 4) + 4) % 4;
  const angle = cropAngle({ ...crop, quarter, tilt });
  const scale = minScale(image, frame, angle) * zoom;
  const extent = frameExtent(frame, angle);
  // Le cadre, en pixels de l'image, doit tenir dans l'image : son centre a donc un jeu limité.
  const maxX = Math.max(0, image.width / 2 - extent.width / (2 * scale));
  const maxY = Math.max(0, image.height / 2 - extent.height / (2 * scale));
  return { zoom, quarter, tilt, x: clamp(crop.x, -maxX, maxX), y: clamp(crop.y, -maxY, maxY) };
}

/** Fait glisser l'image de (dx, dy) pixels du cadre, sans jamais découvrir un bord. */
export function panCrop(image: Size, frame: Size, crop: Crop, dx: number, dy: number): Crop {
  const angle = cropAngle(crop);
  const scale = cropScale(image, frame, crop);
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  // Le glissement, tourné dans les axes de l'image : le point au centre du cadre part en sens inverse.
  return clampCrop(image, frame, {
    ...crop,
    x: crop.x - (dx * cos + dy * sin) / scale,
    y: crop.y - (-dx * sin + dy * cos) / scale,
  });
}

/** Position dans le cadre (depuis son centre) d'un point de l'image (depuis son centre). */
export function toFrame(image: Size, frame: Size, crop: Crop, x: number, y: number) {
  const angle = cropAngle(crop);
  const scale = cropScale(image, frame, crop);
  const dx = (x - crop.x) * scale;
  const dy = (y - crop.y) * scale;
  return {
    x: dx * Math.cos(angle) - dy * Math.sin(angle),
    y: dx * Math.sin(angle) + dy * Math.cos(angle),
  };
}

/**
 * Dessine l'image cadrée, le centre du cadre sur l'origine du contexte. Seule transformation entre
 * l'aperçu et l'image produite : ce qui est dans le cadre est exactement ce qui est envoyé.
 */
export function drawCrop(
  context: CanvasRenderingContext2D,
  source: CanvasImageSource,
  image: Size,
  frame: Size,
  crop: Crop,
): void {
  const scale = cropScale(image, frame, crop);
  context.save();
  context.rotate(cropAngle(crop));
  context.scale(scale, scale);
  context.drawImage(source, -image.width / 2 - crop.x, -image.height / 2 - crop.y);
  context.restore();
}

/** Produit l'image cadrée (618 × 400) dans le format demandé. */
export function exportCrop(
  source: CanvasImageSource,
  image: Size,
  crop: Crop,
  type: string,
): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = CROP_OUTPUT.width;
  canvas.height = CROP_OUTPUT.height;
  const context = canvas.getContext('2d');
  if (!context) return Promise.reject(new Error('Canvas 2D indisponible'));

  context.imageSmoothingQuality = 'high';
  context.translate(CROP_OUTPUT.width / 2, CROP_OUTPUT.height / 2);
  drawCrop(context, source, image, CROP_OUTPUT, crop);
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Impossible de produire l'image"))),
      type,
      0.92, // JPEG et WebP : qualité visuellement sans perte, bien sous les 2 Mo à cette taille
    ),
  );
}
