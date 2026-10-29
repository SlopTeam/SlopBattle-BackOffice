import type { DashboardCardsQuery } from '../generated/graphql';

/** Compte du mode mock (environment.mockApi). */
export const MOCK_ACCOUNT = {
  id: 1,
  email: 'admin@slopbattle.fr',
  password: 'admin',
  role: 'ADMIN',
} as const;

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

export const MOCK_CARDS: DashboardCardsQuery['cards'] = CARDS.map(([title, rarityId], i) => ({
  id: String(i + 1),
  title,
  imageUrl: placeholder(rarityId),
  rarityId,
  createdAt: new Date(Date.UTC(2026, 9, 10 + i)).toISOString(),
  categories:
    i % 3 === 0
      ? [
          { id: '1', name: 'Brainrot' },
          { id: '2', name: 'Meme FR' },
        ]
      : [{ id: '1', name: 'Brainrot' }],
}));

export const MOCK_ADMIN_STATS = { playersCount: 1284, activePlayersCount: 342 };
