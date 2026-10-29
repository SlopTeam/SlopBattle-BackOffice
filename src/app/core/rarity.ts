/**
 * Raretés, reprises du front joueur (constants/rarity.ts + tokens Figma).
 * L'API ne renvoie qu'un `rarityId` : on suppose 1 = Mid … 6 = Goated
 * en attendant une vraie entité Rarity côté back.
 */
export const RARITIES = [
  { code: 'common', label: 'Mid' },
  { code: 'uncommon', label: 'Based' },
  { code: 'rare', label: 'Chad' },
  { code: 'epic', label: 'Sigma' },
  { code: 'legendary', label: 'Ascended' },
  { code: 'goat', label: 'Goated' },
] as const;

export type Rarity = (typeof RARITIES)[number];

export function rarityById(id: number): Rarity | undefined {
  return RARITIES[id - 1];
}
