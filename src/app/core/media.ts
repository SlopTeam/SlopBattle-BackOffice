/** Mêmes limites que l'API (uploadMedia) : vérifiées ici pour répondre sans attendre. */
export const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
export const IMAGE_MAX_SIZE = 2 * 1024 * 1024;

/** Raison du refus d'un fichier, ou '' s'il respecte les limites de l'API. */
export function imageFileError(file: File): string {
  if (!IMAGE_TYPES.includes(file.type)) return 'Format accepté : PNG, JPEG ou WebP.';
  if (file.size > IMAGE_MAX_SIZE) return "L'image doit faire au plus 2 Mo.";
  return '';
}

/** Contenu du fichier en base64, sans le préfixe `data:<type>;base64,`. */
export function readAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '');
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}
