import type {
  BoosterItemFragment,
  CardItemFragment,
  RarityItemFragment,
} from '../generated/graphql';

/** Compte du mode mock (environment.mockApi). */
export const MOCK_ACCOUNT = {
  id: 1,
  email: 'admin@slopbattle.fr',
  password: 'admin',
} as const;

const RARITY_NAMES = ['Mid', 'Based', 'Chad', 'Sigma', 'Ascended', 'Goated'];

/** Raretés de départ, de la plus commune à la plus rare. */
export const MOCK_RARITIES: RarityItemFragment[] = RARITY_NAMES.map((name, i) => {
  const date = new Date(Date.UTC(2026, 9, 1)).toISOString();
  return { id: String(i + 1), name, sortOrder: i + 1, createdAt: date, updatedAt: date };
});

const RARITY_COLORS = ['#9ca3af', '#22c55e', '#3b82f6', '#a855f7', '#f59e0b', '#dc2626'];

function placeholder(rarityId: number): string {
  const color = RARITY_COLORS[rarityId - 1];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 63 88"><rect width="63" height="88" rx="6" fill="#1b1f29"/><rect x="2" y="2" width="59" height="84" rx="5" fill="none" stroke="${color}" stroke-width="3"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

const CARDS: [title: string, rarityId: number][] = [
  ['Tralalero Tralala', 1],
  ['Bombardiro Crocodilo', 1],
  ['Tung Tung Tung Sahur', 1],
  ['Ballerina Cappuccina', 2],
  ['Chimpanzini Bananini', 2],
  ['Brr Brr Patapim', 3],
  ['Lirilì Larilà', 1],
  ['Frigo Camelo', 2],
  ['Trippi Troppi', 4],
  ['Bombombini Gusini', 3],
  ['Cappuccino Assassino', 5],
  ['La Vaca Saturno Saturnita', 6],
];

export const MOCK_CATEGORIES = [
  { id: '1', name: 'Brainrot' },
  { id: '2', name: 'Meme FR' },
  { id: '3', name: 'Animaux' },
];

export const MOCK_TYPES = [
  { id: '1', name: 'Attaque' },
  { id: '2', name: 'Défense' },
  { id: '3', name: 'Soutien' },
];

/** Boosters de départ. */
const BOOSTERS: [
  name: string,
  type: string,
  price: number,
  numberOfCards: number,
  isActive: boolean,
][] = [
  ['Booster Brainrot', 'standard', 100, 5, true],
  ['Booster Meme FR', 'standard', 100, 5, true],
  ['Booster Légendaire', 'premium', 500, 8, true],
  ['Booster Halloween 2025', 'event', 250, 6, false],
];

export const MOCK_BOOSTERS: Omit<BoosterItemFragment, 'cards' | 'rarities'>[] = BOOSTERS.map(
  ([name, type, price, numberOfCards, isActive], i) => {
    const createdAt = new Date(Date.UTC(2026, 9, 1 + i)).toISOString();
    return {
      id: String(i + 1),
      name,
      type,
      price,
      numberOfCards,
      imageUrl: placeholder(i + 1),
      availableFrom: new Date(Date.UTC(2026, 9, 1)).toISOString(),
      availableUntil: new Date(Date.UTC(2026, 11, 31)).toISOString(),
      isActive,
      pityGoal: type === 'event' ? 10 : null,
      createdAt,
      updatedAt: createdAt,
    };
  },
);

/** Cartes de départ. Le mock les copie dans un store modifiable par les mutations. */
export const MOCK_CARDS: CardItemFragment[] = CARDS.map(([title, rarityId], i) => {
  const createdAt = new Date(Date.UTC(2026, 9, 10 + i)).toISOString();
  return {
    id: String(i + 1),
    title,
    description: i % 2 === 0 ? `${title}, star incontestée du brainrot italien.` : null,
    imageUrl: placeholder(rarityId),
    rarity: { id: String(rarityId), name: RARITY_NAMES[rarityId - 1] },
    createdAt,
    updatedAt: createdAt,
    categories: i % 3 === 0 ? MOCK_CATEGORIES.slice(0, 2) : MOCK_CATEGORIES.slice(0, 1),
    types: [MOCK_TYPES[i % MOCK_TYPES.length]],
  };
});
