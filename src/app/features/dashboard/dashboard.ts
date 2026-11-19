import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Apollo } from 'apollo-angular';
import { AuthService } from '../../core/auth/auth.service';
import { NotificationService } from '../../core/notifications/notification.service';
import { DashboardCardsDocument } from '../../core/graphql/generated/graphql';
import { toRarityOptions } from '../../core/rarity';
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
  private readonly notifications = inject(NotificationService);
  protected readonly user = inject(AuthService).user;

  private readonly cardsQuery = this.apollo.watchQuery({ query: DashboardCardsDocument });
  private readonly cardsResult = toSignal(this.cardsQuery.valueChanges);

  private readonly cardsData = computed(() => {
    const result = this.cardsResult();
    return result?.dataState === 'complete' ? result.data : undefined;
  });
  private readonly cards = computed(() => this.cardsData()?.cards);
  private readonly rarityOptions = computed(() => toRarityOptions(this.cardsData()?.rarities));
  protected readonly cardsLoading = computed(() => !this.cards() && !this.cardsResult()?.error);
  protected readonly cardsCount = computed(() => this.cards()?.length ?? null);

  protected readonly byRarity = computed(() => {
    const cards = this.cards() ?? [];
    return this.rarityOptions().map((rarity) => ({
      ...rarity,
      count: cards.filter((card) => card.rarity.id === rarity.id).length,
    }));
  });

  protected readonly recentCards = computed(() => {
    const codes = new Map(this.rarityOptions().map((rarity) => [rarity.id, rarity.code]));
    return [...(this.cards() ?? [])]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, RECENT_CARDS)
      .map((card) => ({ ...card, rarityCode: codes.get(card.rarity.id) }));
  });

  protected async refresh(): Promise<void> {
    try {
      await this.cardsQuery.refetch();
      this.notifications.success('Tableau de bord à jour');
    } catch {
      // Déjà notifié par le client Apollo.
    }
  }
}
