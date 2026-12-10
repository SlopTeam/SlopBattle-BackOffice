import type { IconName } from '../../shared/icon/icon';

export interface NavItem {
  label: string;
  path: string;
  icon: IconName;
  /** Section pas encore construite : affichée avec une étiquette « bientôt ». */
  soon?: boolean;
}

export interface NavSection {
  title?: string;
  items: NavItem[];
}

export const NAV: NavSection[] = [
  { items: [{ label: 'Tableau de bord', path: '/', icon: 'dashboard' }] },
  {
    title: 'Contenu du jeu',
    items: [
      { label: 'Cartes', path: '/cards', icon: 'cards' },
      { label: 'Boosters', path: '/boosters', icon: 'booster' },
      { label: 'Catégories', path: '/categories', icon: 'tag', soon: true },
      { label: 'Types', path: '/types', icon: 'shapes', soon: true },
      { label: 'Raretés', path: '/rarities', icon: 'gem' },
      { label: 'Images', path: '/images', icon: 'image' },
    ],
  },
  {
    title: 'Communauté',
    items: [{ label: 'Joueurs', path: '/players', icon: 'users', soon: true }],
  },
];
