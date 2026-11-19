/**
 * Codes de couleur (data-rarity, voir styles.scss) repris du front joueur.
 * Les raretés viennent de l'API : la couleur est attribuée selon la position
 * dans l'ordre d'affichage (la 1re rareté est « common », la 6e « goat »).
 * Au-delà de 6 raretés, les suivantes gardent la couleur neutre par défaut.
 */
export const RARITY_CODES = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'goat'] as const;

export interface RarityLike {
  id: string;
  name: string;
  sortOrder?: number | null;
}

export interface RarityOption {
  id: string;
  name: string;
  /** Valeur de l'attribut data-rarity, undefined si la rareté n'a pas de couleur dédiée. */
  code: string | undefined;
}

/** Ordre d'affichage croissant ; sans ordre, en fin de liste puis par nom. */
export function sortRarities<T extends RarityLike>(rarities: readonly T[]): T[] {
  const order = (r: T) => r.sortOrder ?? Number.MAX_SAFE_INTEGER;
  return [...rarities].sort((a, b) => order(a) - order(b) || a.name.localeCompare(b.name));
}

export function toRarityOptions(rarities: readonly RarityLike[] | undefined): RarityOption[] {
  return sortRarities(rarities ?? []).map(({ id, name }, index) => ({
    id,
    name,
    code: RARITY_CODES[index],
  }));
}
