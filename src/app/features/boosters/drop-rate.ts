export const MIN_DROP_RATE = 0.001;
export const MAX_DROP_RATE = 1;

/**
 * L'API stocke le drop rate en entier. Le back-office le saisit en pourcentage (0,001 à 1) :
 * on l'envoie multiplié par 1000 (1 à 1000), et 0 signifie « pas de drop rate » (null).
 */
const API_SCALE = 1000;

export function toApiRate(rate: number | null): number {
  return rate === null ? 0 : Math.round(rate * API_SCALE);
}

export function fromApiRate(rate: number): number | null {
  return rate > 0 ? Number((rate / API_SCALE).toFixed(3)) : null;
}

/** null (non renseigné) est valide ; sinon 0,001 à 1 avec au plus 3 décimales. */
export function isValidRate(rate: number | null): boolean {
  if (rate === null) return true;
  const scaled = rate * API_SCALE;
  return (
    Number.isFinite(rate) &&
    rate >= MIN_DROP_RATE &&
    rate <= MAX_DROP_RATE &&
    Math.abs(scaled - Math.round(scaled)) < 1e-6
  );
}
