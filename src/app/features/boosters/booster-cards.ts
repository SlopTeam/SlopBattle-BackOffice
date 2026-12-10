import {
  ChangeDetectionStrategy,
  Component,
  WritableSignal,
  computed,
  effect,
  inject,
  linkedSignal,
  signal,
  untracked,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Apollo } from 'apollo-angular';
import { debounceTime, distinctUntilChanged, firstValueFrom, map } from 'rxjs';
import {
  AddCardToBoosterDocument,
  BoosterCardsListDocument,
  BoosterLinksDocument,
  RemoveCardFromBoosterDocument,
  UpdateBoosterCardDocument,
  type BoosterCardsListQuery,
  type CardsFilterInput,
} from '../../core/graphql/generated/graphql';
import { NotificationService } from '../../core/notifications/notification.service';
import { toRarityOptions } from '../../core/rarity';
import { Icon } from '../../shared/icon/icon';
import { MAX_DROP_RATE, MIN_DROP_RATE, fromApiRate, isValidRate, toApiRate } from './drop-rate';

export { fromApiRate, toApiRate } from './drop-rate';
const DEFAULT_BATCH_SIZE = 50;

export type SortKey = 'title-asc' | 'title-desc' | 'oldest' | 'newest';

export const SORT_OPTIONS: { key: SortKey; label: string }[] = [
  { key: 'title-asc', label: 'Titre (A → Z)' },
  { key: 'title-desc', label: 'Titre (Z → A)' },
  { key: 'oldest', label: 'Création (plus ancienne)' },
  { key: 'newest', label: 'Création (plus récente)' },
];
/** Sélection des cartes d'un booster et de leur drop rate (enregistrée en une fois). */
@Component({
  selector: 'app-booster-cards-page',
  imports: [ReactiveFormsModule, RouterLink, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './booster-cards.html',
  styleUrl: './booster-cards.scss',
  host: {
    '(document:pointerup)': 'endDrag()',
    '(document:pointercancel)': 'endDrag()',
  },
})
export class BoosterCardsPage {
  private readonly apollo = inject(Apollo);
  private readonly notifications = inject(NotificationService);

  /** Paramètre de route `:id`. */
  protected readonly id = inject(ActivatedRoute).snapshot.paramMap.get('id') ?? '';

  protected readonly minRate = MIN_DROP_RATE;
  protected readonly maxRate = MAX_DROP_RATE;
  protected readonly sortOptions = SORT_OPTIONS;

  private readonly linksQuery = this.apollo.watchQuery({
    query: BoosterLinksDocument,
    variables: { id: this.id },
  });
  private readonly linksResult = toSignal(this.linksQuery.valueChanges);

  /** Cartes filtrées côté serveur (`cards(filter: …)`) ; changer un filtre relance la requête. */
  private readonly cardsQuery = this.apollo.watchQuery({
    query: BoosterCardsListDocument,
    variables: { filter: undefined },
    notifyOnNetworkStatusChange: true,
  });
  /** Dernière liste reçue : conservée pendant le rechargement pour ne pas vider la grille. */
  private readonly cardsData = signal<BoosterCardsListQuery | undefined>(undefined);
  private readonly cardsError = signal(false);
  protected readonly searching = signal(false);

  private readonly boosterData = computed(() => {
    const result = this.linksResult();
    return result?.dataState === 'complete' ? result.data : undefined;
  });
  protected readonly loading = computed(
    () =>
      (!this.boosterData() && !this.linksResult()?.error) ||
      (!this.cardsData() && !this.cardsError()),
  );
  protected readonly failed = computed(
    () => !!this.linksResult()?.error || (!this.cardsData() && this.cardsError()),
  );
  protected readonly boosterName = computed(() => this.boosterData()?.booster.name ?? '');

  /** Liaisons carte ↔ booster déjà enregistrées, par id de carte. */
  private readonly links = computed(
    () =>
      new Map(
        (this.boosterData()?.booster.cards ?? []).map((link) => [
          link.card.id,
          { linkId: link.id, dropRate: fromApiRate(link.dropRate), isBanner: link.isBanner },
        ]),
      ),
  );

  /** Sélection en cours d'édition (id de carte → drop rate saisi), remise à zéro à chaque rechargement. */
  protected readonly selection = linkedSignal<ReadonlyMap<string, number | null>>(() =>
    this.savedSelection(),
  );

  /** Cartes marquées « bannière » (pity), éditées avec la sélection et enregistrées avec elle. */
  protected readonly banners = linkedSignal<ReadonlySet<string>>(() => this.savedBanners());

  private readonly rarityOptions = computed(() => toRarityOptions(this.cardsData()?.rarities));

  protected readonly search = new FormControl('', { nonNullable: true });
  protected readonly searchTerm = signal('');
  /** Filtres envoyés à l'API (id sélectionné, '' = pas de filtre). */
  protected readonly rarityFilter = signal('');
  protected readonly categoryFilter = signal('');
  protected readonly typeFilter = signal('');
  protected readonly sortKey = signal<SortKey>('title-asc');
  protected readonly batchSize = signal(DEFAULT_BATCH_SIZE);

  protected readonly rarityChoices = computed(() => this.rarityOptions());
  protected readonly categoryChoices = computed(() => this.cardsData()?.categories ?? []);
  protected readonly typeChoices = computed(() => this.cardsData()?.cardTypes ?? []);

  /** Argument `filter` de `cards(filter: …)` ; undefined quand aucun filtre n'est actif. */
  private readonly filter = computed<CardsFilterInput | undefined>(() => {
    const filter: CardsFilterInput = {};
    if (this.searchTerm()) filter.search = this.searchTerm();
    if (this.rarityFilter()) filter.rarityId = Number(this.rarityFilter());
    if (this.categoryFilter()) filter.categoryIds = [Number(this.categoryFilter())];
    if (this.typeFilter()) filter.typeIds = [Number(this.typeFilter())];
    return Object.keys(filter).length ? filter : undefined;
  });
  protected readonly hasFilters = computed(() => !!this.filter());

  protected readonly hideImages = signal(false);
  protected readonly saving = signal(false);

  private readonly allCards = computed(() => {
    const codes = new Map(this.rarityOptions().map((rarity) => [rarity.id, rarity.code]));
    return [...(this.cardsData()?.cards ?? [])].map((card) => ({
      ...card,
      rarityCode: codes.get(card.rarity.id),
    }));
  });

  /** Cartes affichées (déjà filtrées par l'API), triées par titre ou par date de création. */
  protected readonly cards = computed(() => {
    const key = this.sortKey();
    const byTitle = (a: { title: string }, b: { title: string }) => a.title.localeCompare(b.title);
    return [...this.allCards()].sort((a, b) => {
      switch (key) {
        case 'title-desc':
          return byTitle(b, a);
        case 'oldest':
          return a.createdAt.localeCompare(b.createdAt) || byTitle(a, b);
        case 'newest':
          return b.createdAt.localeCompare(a.createdAt) || byTitle(a, b);
        default:
          return byTitle(a, b);
      }
    });
  });

  protected readonly selectedCount = computed(() => this.selection().size);

  /** Écarts entre la sélection éditée et ce qui est enregistré. */
  private readonly changes = computed(() => {
    const links = this.links();
    const selection = this.selection();
    const banners = this.banners();
    const add: { cardId: string; dropRate: number | null; isBanner: boolean }[] = [];
    const update: { linkId: string; dropRate: number | null; isBanner: boolean }[] = [];
    const remove: string[] = [];

    for (const [cardId, rate] of selection) {
      if (!isValidRate(rate)) continue;
      const link = links.get(cardId);
      const isBanner = banners.has(cardId);
      if (!link) add.push({ cardId, dropRate: rate, isBanner });
      else if (link.dropRate !== rate || link.isBanner !== isBanner)
        update.push({ linkId: link.linkId, dropRate: rate, isBanner });
    }
    for (const [cardId, link] of links) {
      if (!selection.has(cardId)) remove.push(link.linkId);
    }
    return { add, update, remove };
  });

  protected readonly changeCount = computed(() => {
    const { add, update, remove } = this.changes();
    return add.length + update.length + remove.length;
  });
  protected readonly hasInvalidRate = computed(() =>
    [...this.selection().values()].some((rate) => !isValidRate(rate)),
  );

  /** Mode du glisser-sélectionner en cours (null = aucun). */
  private dragMode: 'select' | 'deselect' | null = null;
  /** Évite qu'un clic souris déjà traité au pointerdown ne bascule la carte une seconde fois. */
  private skipClick = false;

  constructor() {
    this.cardsQuery.valueChanges.pipe(takeUntilDestroyed()).subscribe((result) => {
      this.searching.set(result.loading);
      if (result.dataState === 'complete') {
        this.cardsData.set(result.data);
        this.cardsError.set(false);
      } else if (result.error) {
        this.cardsError.set(true);
      }
    });

    // Les filtres partent à l'API (`cards(filter: …)`), pas de filtrage côté navigateur.
    this.search.valueChanges
      .pipe(
        debounceTime(250),
        map((value) => value.trim()),
        distinctUntilChanged(),
        takeUntilDestroyed(),
      )
      .subscribe((term) => this.searchTerm.set(term));

    effect(() => {
      const filter = this.filter();
      // Les erreurs réseau remontent par valueChanges ; on ignore le rejet (ex. requête annulée à la fermeture).
      untracked(() => void this.cardsQuery.setVariables({ filter }).catch(() => undefined));
    });
  }

  protected setFilter(filter: WritableSignal<string>, event: Event): void {
    filter.set((event.target as HTMLSelectElement).value);
  }

  protected resetFilters(): void {
    this.search.setValue('');
    this.searchTerm.set('');
    this.rarityFilter.set('');
    this.categoryFilter.set('');
    this.typeFilter.set('');
  }

  protected isSelected(cardId: string): boolean {
    return this.selection().has(cardId);
  }

  protected rateOf(cardId: string): number | null {
    return this.selection().get(cardId) ?? null;
  }

  protected isInvalid(cardId: string): boolean {
    return this.isSelected(cardId) && !isValidRate(this.rateOf(cardId));
  }

  protected isBanner(cardId: string): boolean {
    return this.banners().has(cardId);
  }

  protected setBanner(cardId: string, event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    this.banners.update((current) => {
      const next = new Set(current);
      if (checked) next.add(cardId);
      else next.delete(cardId);
      return next;
    });
  }

  private savedBanners(): ReadonlySet<string> {
    return new Set([...this.links()].filter(([, link]) => link.isBanner).map(([cardId]) => cardId));
  }

  private savedSelection(): ReadonlyMap<string, number | null> {
    return new Map([...this.links()].map(([cardId, link]) => [cardId, link.dropRate]));
  }

  /** Sélectionne ou désélectionne ces cartes (le drop rate d'une carte déjà liée est conservé). */
  private setMany(cardIds: readonly string[], selected: boolean): void {
    this.selection.update((current) => {
      const next = new Map(current);
      for (const cardId of cardIds) {
        if (!selected) next.delete(cardId);
        else if (!next.has(cardId)) next.set(cardId, this.links().get(cardId)?.dropRate ?? null);
      }
      return next;
    });
  }

  /** Appui souris : bascule la carte et fixe le mode appliqué aux cartes survolées ensuite. */
  protected startDrag(cardId: string, event: PointerEvent): void {
    if (event.pointerType === 'touch' || event.button !== 0) return;
    const select = !this.isSelected(cardId);
    this.dragMode = select ? 'select' : 'deselect';
    this.skipClick = true;
    this.setMany([cardId], select);
  }

  protected dragOver(cardId: string, event: PointerEvent): void {
    if (!this.dragMode) return;
    if (!(event.buttons & 1)) {
      this.dragMode = null;
      return;
    }
    this.setMany([cardId], this.dragMode === 'select');
  }

  protected endDrag(): void {
    this.dragMode = null;
    // Le clic suit le pointerup : on ne réarme qu'après lui.
    setTimeout(() => (this.skipClick = false));
  }

  /** Clavier et tactile : un clic bascule la carte (la souris est gérée par startDrag). */
  protected onPick(cardId: string): void {
    if (this.skipClick) return;
    this.setMany([cardId], !this.isSelected(cardId));
  }

  protected setRate(cardId: string, event: Event): void {
    const raw = (event.target as HTMLInputElement).value;
    const rate = raw === '' ? null : Number(raw);
    this.selection.update((current) => new Map(current).set(cardId, rate));
  }

  protected setBatchSize(event: Event): void {
    const size = Math.floor(Number((event.target as HTMLInputElement).value));
    this.batchSize.set(Number.isFinite(size) && size > 0 ? size : 1);
  }

  /** Sélectionne les N prochaines cartes non sélectionnées, dans l'ordre affiché. */
  protected selectNext(): void {
    const next = this.cards()
      .filter((card) => !this.isSelected(card.id))
      .slice(0, this.batchSize())
      .map((card) => card.id);
    this.setMany(next, true);
  }

  protected selectAll(): void {
    this.setMany(
      this.cards().map((card) => card.id),
      true,
    );
  }

  protected deselectAll(): void {
    this.setMany(
      this.cards().map((card) => card.id),
      false,
    );
  }

  protected discard(): void {
    this.selection.set(this.savedSelection());
    this.banners.set(this.savedBanners());
  }

  protected retry(): void {
    void this.linksQuery.refetch();
    void this.cardsQuery.refetch();
  }

  protected async save(): Promise<void> {
    if (this.saving() || !this.changeCount() || this.hasInvalidRate()) return;

    const { add, update, remove } = this.changes();
    const boosterId = Number(this.id);
    this.saving.set(true);
    try {
      const results = await Promise.allSettled([
        ...add.map(({ cardId, dropRate, isBanner }) =>
          firstValueFrom(
            this.apollo.mutate({
              mutation: AddCardToBoosterDocument,
              variables: {
                input: {
                  boosterId,
                  cardId: Number(cardId),
                  dropRate: toApiRate(dropRate),
                  isBanner,
                },
              },
            }),
          ),
        ),
        ...update.map(({ linkId, dropRate, isBanner }) =>
          firstValueFrom(
            this.apollo.mutate({
              mutation: UpdateBoosterCardDocument,
              variables: { id: linkId, input: { dropRate: toApiRate(dropRate), isBanner } },
            }),
          ),
        ),
        ...remove.map((linkId) =>
          firstValueFrom(
            this.apollo.mutate({
              mutation: RemoveCardFromBoosterDocument,
              variables: { id: linkId },
            }),
          ),
        ),
      ]);

      // Les erreurs sont déjà notifiées par le client Apollo ; on recharge pour refléter l'état réel.
      await this.linksQuery.refetch();
      const failures = results.filter((r) => r.status === 'rejected').length;
      if (!failures) {
        this.notifications.success(
          'Booster mis à jour',
          `${this.selectedCount()} carte${this.selectedCount() > 1 ? 's' : ''} dans « ${this.boosterName()} ».`,
        );
      }
    } finally {
      this.saving.set(false);
    }
  }
}
