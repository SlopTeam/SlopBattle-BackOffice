import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { CombinedGraphQLErrors, ServerError } from '@apollo/client/errors';
import { Apollo } from 'apollo-angular';
import { AuthService } from '../../core/auth/auth.service';
import {
  DashboardCardsDocument,
  DashboardPlayersDocument,
} from '../../core/graphql/generated/graphql';
import { RARITIES, rarityById } from '../../core/rarity';
import { Icon } from '../../shared/icon/icon';
import { StatTile } from './stat-tile';

const RECENT_CARDS = 5;

@Component({
  selector: 'app-dashboard-page',
  imports: [StatTile, Icon, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class DashboardPage {
  private readonly apollo = inject(Apollo);
  protected readonly user = inject(AuthService).user;

  // Deux requêtes séparées : si `adminStats` n'existe pas encore côté API,
  // les stats cartes s'affichent quand même.
  private readonly cardsQuery = this.apollo.watchQuery({ query: DashboardCardsDocument });
  private readonly playersQuery = this.apollo.watchQuery({ query: DashboardPlayersDocument });

  private readonly cardsResult = toSignal(this.cardsQuery.valueChanges);
  private readonly playersResult = toSignal(this.playersQuery.valueChanges);

  private readonly cards = computed(() => {
    const result = this.cardsResult();
    return result?.dataState === 'complete' ? result.data.cards : undefined;
  });
  protected readonly cardsLoading = computed(() => !this.cards() && !this.cardsResult()?.error);
  protected readonly cardsError = computed(() => this.cardsResult()?.error ?? null);
  protected readonly cardsCount = computed(() => this.cards()?.length ?? null);

  protected readonly players = computed(() => {
    const result = this.playersResult();
    return result?.dataState === 'complete' ? result.data.adminStats : null;
  });
  protected readonly playersLoading = computed(
    () => !this.players() && !this.playersResult()?.error,
  );
  /** Vrai tant que le back n'expose pas `adminStats` (erreur de validation GraphQL). */
  protected readonly playersNotImplemented = computed(() => {
    const error = this.playersResult()?.error;
    // Une requête invalide revient en HTTP 400 (ServerError), une erreur de résolution en 200.
    if (ServerError.is(error)) return error.bodyText.includes('adminStats');
    return (
      CombinedGraphQLErrors.is(error) && error.errors.some((e) => e.message.includes('adminStats'))
    );
  });

  protected readonly byRarity = computed(() => {
    const cards = this.cards() ?? [];
    return RARITIES.map((rarity, index) => ({
      ...rarity,
      count: cards.filter((card) => card.rarityId === index + 1).length,
    }));
  });

  protected readonly recentCards = computed(() =>
    [...(this.cards() ?? [])]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, RECENT_CARDS)
      .map((card) => ({ ...card, rarity: rarityById(card.rarityId) })),
  );

  protected refresh(): void {
    void this.cardsQuery.refetch();
    void this.playersQuery.refetch();
  }
}
