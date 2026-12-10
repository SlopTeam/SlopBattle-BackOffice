import type { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/auth/auth.guards';

export const routes: Routes = [
  {
    path: 'login',
    title: 'Connexion · Slop Battle BO',
    canMatch: [guestGuard],
    loadComponent: () => import('./features/auth/login/login').then((m) => m.LoginPage),
  },
  {
    path: '',
    canMatch: [authGuard],
    loadComponent: () => import('./layout/shell/shell').then((m) => m.Shell),
    children: [
      {
        path: '',
        title: 'Tableau de bord · Slop Battle BO',
        loadComponent: () => import('./features/dashboard/dashboard').then((m) => m.DashboardPage),
      },
      {
        path: 'cards',
        title: 'Cartes · Slop Battle BO',
        loadComponent: () => import('./features/cards/cards').then((m) => m.CardsPage),
      },
      {
        path: 'boosters',
        title: 'Boosters · Slop Battle BO',
        loadComponent: () => import('./features/boosters/boosters').then((m) => m.BoostersPage),
      },
      {
        path: 'boosters/:id/cards',
        title: 'Cartes du booster · Slop Battle BO',
        loadComponent: () =>
          import('./features/boosters/booster-cards').then((m) => m.BoosterCardsPage),
      },
      {
        path: 'images',
        title: 'Images · Slop Battle BO',
        loadComponent: () => import('./features/images/images').then((m) => m.ImagesPage),
      },
      {
        path: 'rarities',
        title: 'Raretés · Slop Battle BO',
        loadComponent: () => import('./features/rarities/rarities').then((m) => m.RaritiesPage),
      },
      // Sections prévues : la sidebar y mène déjà, la page indique que c'est à venir.
      ...[
        { path: 'categories', label: 'Catégories' },
        { path: 'types', label: 'Types' },
        { path: 'players', label: 'Joueurs' },
      ].map(({ path, label }) => ({
        path,
        title: `${label} · Slop Battle BO`,
        data: { label },
        loadComponent: () =>
          import('./features/coming-soon/coming-soon').then((m) => m.ComingSoonPage),
      })),
    ],
  },
  { path: '**', redirectTo: '' },
];
