import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Apollo } from 'apollo-angular';
import { debounceTime, firstValueFrom, map } from 'rxjs';
import {
  CardFormOptionsDocument,
  CardsListDocument,
  RemoveCardDocument,
  type CardItemFragment,
} from '../../core/graphql/generated/graphql';
import { NotificationService } from '../../core/notifications/notification.service';
import { RARITIES, rarityById } from '../../core/rarity';
import { ConfirmDialog } from '../../shared/dialog/confirm-dialog';
import { Icon } from '../../shared/icon/icon';
import { CardFormDialog } from './card-form-dialog';

/** Minuscules sans accents, pour une recherche tolérante. */
function normalize(value: string): string {
  return value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}

@Component({
  selector: 'app-cards-page',
  imports: [ReactiveFormsModule, DatePipe, Icon, CardFormDialog, ConfirmDialog],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './cards.html',
  styleUrl: './cards.scss',
})
export class CardsPage {
  private readonly apollo = inject(Apollo);
  private readonly notifications = inject(NotificationService);

  private readonly cardsQuery = this.apollo.watchQuery({ query: CardsListDocument });
  private readonly cardsResult = toSignal(this.cardsQuery.valueChanges);
  private readonly optionsResult = toSignal(
    this.apollo.watchQuery({ query: CardFormOptionsDocument }).valueChanges,
  );

  private readonly cards = computed(() => {
    const result = this.cardsResult();
    return result?.dataState === 'complete' ? result.data.cards : undefined;
  });
  protected readonly loading = computed(() => !this.cards() && !this.cardsResult()?.error);
  protected readonly failed = computed(() => !this.cards() && !!this.cardsResult()?.error);
  protected readonly total = computed(() => this.cards()?.length ?? 0);

  protected readonly options = computed(() => {
    const result = this.optionsResult();
    return result?.dataState === 'complete' ? result.data : undefined;
  });

  protected readonly search = new FormControl('', { nonNullable: true });
  private readonly searchTerm = toSignal(
    this.search.valueChanges.pipe(debounceTime(150), map(normalize)),
    { initialValue: '' },
  );
  /** Filtre de rareté (rarityId), null = toutes. */
  protected readonly rarityFilter = signal<number | null>(null);

  protected readonly rarities = computed(() => {
    const cards = this.cards() ?? [];
    return RARITIES.map((rarity, index) => ({
      ...rarity,
      id: index + 1,
      count: cards.filter((card) => Number(card.rarity.id) === index + 1).length,
    }));
  });

  protected readonly filtered = computed(() => {
    const term = this.searchTerm();
    const rarityId = this.rarityFilter();
    return (this.cards() ?? [])
      .filter((card) => rarityId === null || Number(card.rarity.id) === rarityId)
      .filter((card) => !term || normalize(card.title).includes(term))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((card) => {
        const rarityId = Number(card.rarity.id);
        return { ...card, rarityStyle: rarityById(rarityId) };
      });
  });

  protected readonly hasFilters = computed(
    () => this.searchTerm() !== '' || this.rarityFilter() !== null,
  );

  /** undefined = formulaire fermé, null = création, carte = édition. */
  protected readonly editing = signal<CardItemFragment | null | undefined>(undefined);
  protected readonly deleting = signal<CardItemFragment | undefined>(undefined);
  protected readonly removing = signal(false);

  /** Cartes dont l'image ne se charge pas : on affiche un emplacement vide à la place. */
  protected readonly brokenImages = signal<ReadonlySet<string>>(new Set());

  protected markBroken(id: string): void {
    this.brokenImages.update((ids) => new Set(ids).add(id));
  }

  protected toggleRarity(id: number): void {
    this.rarityFilter.update((current) => (current === id ? null : id));
  }

  protected resetFilters(): void {
    this.search.setValue('');
    this.rarityFilter.set(null);
  }

  protected retry(): void {
    void this.cardsQuery.refetch();
  }

  protected async confirmRemove(): Promise<void> {
    const card = this.deleting();
    if (!card || this.removing()) return;

    this.removing.set(true);
    try {
      await firstValueFrom(
        this.apollo.mutate({
          mutation: RemoveCardDocument,
          variables: { id: card.id },
          update: (cache) => {
            cache.evict({ id: cache.identify({ __typename: 'Card', id: card.id }) });
            cache.gc();
          },
          refetchQueries: ['CardsList'],
        }),
      );
      this.notifications.success('Carte supprimée', `« ${card.title} » a été supprimée.`);
      this.deleting.set(undefined);
    } catch {
      // Déjà notifié par le client Apollo.
    } finally {
      this.removing.set(false);
    }
  }
}
