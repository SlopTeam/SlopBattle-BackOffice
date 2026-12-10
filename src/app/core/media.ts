import { formatDate } from '@angular/common';
import type { UploadMediaInput } from './graphql/generated/graphql';

/** Mêmes limites que l'API (uploadMedia) : vérifiées ici pour répondre sans attendre. */
export const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
export const IMAGE_MAX_SIZE = 2 * 1024 * 1024;

/** Fichier choisi avant recadrage (photo de téléphone) : seule l'image produite doit tenir dans les 2 Mo. */
export const SOURCE_MAX_SIZE = 10 * 1024 * 1024;

/** Raison du refus d'un fichier à recadrer, ou '' s'il peut ouvrir l'éditeur. */
export function sourceFileError(file: File): string {
  if (!IMAGE_TYPES.includes(file.type)) return 'Format accepté : PNG, JPEG ou WebP.';
  if (file.size > SOURCE_MAX_SIZE) return "L'image d'origine doit faire au plus 10 Mo.";
  return '';
}

/** Raison du refus d'un fichier, ou '' s'il respecte les limites de l'API. */
export function imageFileError(file: File): string {
  if (!IMAGE_TYPES.includes(file.type)) return 'Format accepté : PNG, JPEG ou WebP.';
  if (file.size > IMAGE_MAX_SIZE) return "L'image doit faire au plus 2 Mo.";
  return '';
}

/** Contenu du fichier en base64, sans le préfixe `data:<type>;base64,`. */
function readAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '');
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

/** Variables d'envoi d'un fichier : son contenu, et son nom d'origine pour le retrouver ensuite. */
export async function uploadInput(file: File): Promise<UploadMediaInput> {
  return { data: await readAsBase64(file), mimeType: file.type, name: file.name };
}

/** Images chargées à chaque « Charger plus » de la galerie (l'API en sert 100 au plus). */
export const MEDIA_PAGE_SIZE = 24;

/** Images par page dans l'onglet Images. */
export const IMAGES_PAGE_SIZE = 16;

/** Délai de saisie avant d'interroger l'API : une requête par pause, pas une par touche. */
export const MEDIA_SEARCH_DEBOUNCE_MS = 300;

/** Désigne une image : son nom de fichier, sinon sa date de dépôt (images envoyées avant qu'il soit gardé). */
export function mediaLabel(
  media: { name: string | null; createdAt: string },
  locale: string,
): string {
  return media.name
    ? `« ${media.name} »`
    : `l'image du ${formatDate(media.createdAt, 'd MMM y, HH:mm', locale)}`;
}
