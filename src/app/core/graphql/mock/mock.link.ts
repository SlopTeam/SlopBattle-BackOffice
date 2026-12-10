import { ApolloLink } from '@apollo/client';
import { Observable } from 'rxjs';
import type {
  AddCardToBoosterInput,
  AddRarityToBoosterInput,
  BoosterItemFragment,
  CardItemFragment,
  CardsFilterInput,
  CreateBoosterInput,
  CreateCardInput,
  CreateRarityInput,
  MediaFilterInput,
  MediaSort,
  RarityItemFragment,
  UpdateBoosterCardInput,
  UpdateBoosterInput,
  UpdateBoosterRarityInput,
  UpdateCardInput,
  UpdateRarityInput,
  UploadMediaInput,
} from '../generated/graphql';
import {
  MOCK_ACCOUNT,
  MOCK_BOOSTERS,
  MOCK_CARDS,
  MOCK_CATEGORIES,
  MOCK_RARITIES,
  MOCK_TYPES,
} from './fixtures';

type Resolver = (variables: Record<string, unknown>) => Record<string, unknown>;

class MockError extends Error {}

/** JWT factice (non signé) valable 8 h, pour que TokenStorage le considère valide. */
function mockToken(): string {
  const encode = (value: object) =>
    btoa(JSON.stringify(value)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
  const exp = Math.floor(Date.now() / 1000) + 8 * 3600;
  return `${encode({ alg: 'none', typ: 'JWT' })}.${encode({ sub: MOCK_ACCOUNT.id, exp })}.mock`;
}

const adminMe = { id: MOCK_ACCOUNT.id, email: MOCK_ACCOUNT.email };

/** Store en mémoire : les mutations le modifient jusqu'au rechargement de la page. */
let cards: CardItemFragment[] = structuredClone(MOCK_CARDS);
let nextCardId = cards.length + 1;
let rarities: RarityItemFragment[] = structuredClone(MOCK_RARITIES);
let nextRarityId = rarities.length + 1;
let boosters: MockBooster[] = structuredClone(MOCK_BOOSTERS);
let nextBoosterId = boosters.length + 1;

type MockBooster = Omit<BoosterItemFragment, 'cards' | 'rarities'>;

interface MockBoosterRarity {
  id: string;
  boosterId: string;
  rarityId: string;
  dropRate: number;
}

interface MockBoosterCard {
  id: string;
  boosterId: string;
  cardId: string;
  dropRate: number;
  isBanner: boolean;
}
const INITIAL_BOOSTER_CARDS: MockBoosterCard[] = [
  { id: '1', boosterId: '1', cardId: '1', dropRate: 500, isBanner: false },
  { id: '2', boosterId: '1', cardId: '4', dropRate: 300, isBanner: false },
];
let boosterCards: MockBoosterCard[] = structuredClone(INITIAL_BOOSTER_CARDS);
let nextBoosterCardId = boosterCards.length + 1;
const INITIAL_BOOSTER_RARITIES: MockBoosterRarity[] = [
  { id: '1', boosterId: '1', rarityId: '1', dropRate: 700 },
  { id: '2', boosterId: '1', rarityId: '3', dropRate: 300 },
];
let boosterRarities: MockBoosterRarity[] = structuredClone(INITIAL_BOOSTER_RARITIES);
let nextBoosterRarityId = boosterRarities.length + 1;

/** Numéro du dernier lien créé : seul lui lit et modifie le store. */
let lastLink = 0;

/** Remet le store dans son état de départ (le module est partagé entre les tests d'un même worker). */
function resetStore(): void {
  cards = structuredClone(MOCK_CARDS);
  nextCardId = cards.length + 1;
  rarities = structuredClone(MOCK_RARITIES);
  nextRarityId = rarities.length + 1;
  boosters = structuredClone(MOCK_BOOSTERS);
  nextBoosterId = boosters.length + 1;
  boosterCards = structuredClone(INITIAL_BOOSTER_CARDS);
  nextBoosterCardId = boosterCards.length + 1;
  boosterRarities = structuredClone(INITIAL_BOOSTER_RARITIES);
  nextBoosterRarityId = boosterRarities.length + 1;
  medias.clear();
  nextMediaId = 1;
}

const typedBoosterCard = (link: MockBoosterCard) =>
  typed('BoosterCardsEntity', {
    id: link.id,
    dropRate: link.dropRate,
    isBanner: link.isBanner,
    card: typed('Card', { id: link.cardId }),
  });

/** Le booster expose ses liaisons (la liste n'en affiche que le nombre). */
const typedBooster = (booster: MockBooster) =>
  typed('BoosterEntity', {
    ...booster,
    cards: boosterCards
      .filter((l) => l.boosterId === booster.id)
      .map((l) => typed('BoosterCardsEntity', { id: l.id })),
    rarities: boosterRarities
      .filter((l) => l.boosterId === booster.id)
      .map((l) => typed('BoosterRarityEntity', { id: l.id })),
  });

const typedBoosterRarity = (link: MockBoosterRarity) =>
  typed('BoosterRarityEntity', {
    id: link.id,
    dropRate: link.dropRate,
    rarity: typed('RarityEntity', { id: link.rarityId }),
  });

function findBoosterRarity(id: unknown): MockBoosterRarity {
  const link = boosterRarities.find((l) => l.id === String(id));
  if (!link) throw new MockError(`Liaison ${id} introuvable`);
  return link;
}

function findBoosterCard(id: unknown): MockBoosterCard {
  const link = boosterCards.find((l) => l.id === String(id));
  if (!link) throw new MockError(`Liaison ${id} introuvable`);
  return link;
}

function findBooster(id: unknown): MockBooster {
  const booster = boosters.find((b) => b.id === String(id));
  if (!booster) throw new MockError(`Booster ${id} introuvable`);
  return booster;
}
/** Images « envoyées » : gardées en data URL, l'API les servirait sous /media. */
const medias = new Map<string, { url: string; name: string | null; createdAt: string }>();
let nextMediaId = 1;

/** mediasPage comme l'API : recherche sur le nom ou le titre d'une carte, filtre, tri, pages. */
function mediasPage(variables: Record<string, unknown>) {
  const filter = (variables['filter'] ?? {}) as MediaFilterInput;
  const search = filter.search?.trim().toLowerCase();
  const pageSize = Math.min(Math.max(Number(variables['pageSize'] ?? 20), 1), 100);
  const page = Math.max(Number(variables['page'] ?? 1), 1);
  const all = [...medias]
    .map(([id, media]) => {
      const used = cards.filter((c) => c.imageUrl === media.url);
      return { id, ...media, used };
    })
    .filter(
      ({ name, used }) =>
        (!search ||
          name?.toLowerCase().includes(search) ||
          used.some((c) => c.title.toLowerCase().includes(search))) &&
        (!filter.unused || used.length === 0),
    );
  // ids croissants = ordre de dépôt
  if ((variables['sort'] as MediaSort | undefined) !== 'OLDEST') all.reverse();
  return typed('MediasPage', {
    items: all
      .slice((page - 1) * pageSize, page * pageSize)
      .map(({ used, ...media }) => typed('Media', { ...media, cardCount: used.length })),
    total: all.length,
    page,
    pageSize,
    pageCount: Math.max(1, Math.ceil(all.length / pageSize)),
  });
}

function findRarity(id: unknown): RarityItemFragment {
  const rarity = rarities.find((r) => r.id === String(id));
  if (!rarity) throw new MockError(`Rareté ${id} introuvable`);
  return rarity;
}

function findCard(id: unknown): CardItemFragment {
  const card = cards.find((c) => c.id === String(id));
  if (!card) throw new MockError(`Carte ${id} introuvable`);
  return card;
}

function findMedia(id: unknown): string {
  const media = medias.get(String(id));
  if (!media) throw new MockError(`Image ${id} introuvable`);
  return media.url;
}

function rarityRef({ id, name }: RarityItemFragment): CardItemFragment['rarity'] {
  return { id, name };
}

function pick<T extends { id: string }>(source: T[], ids: number[] | null | undefined): T[] {
  return source.filter((item) => ids?.includes(Number(item.id)));
}

/** Le cache Apollo a besoin de __typename pour résoudre les fragments (l'API le renvoie). */
const typed = <T extends object>(__typename: string, value: T) => ({ __typename, ...value });
const typedCard = (card: CardItemFragment) =>
  typed('Card', {
    ...card,
    rarity: typed('RarityEntity', rarityRef(findRarity(card.rarity.id))),
    categories: card.categories.map((c) => typed('CategoryEntity', c)),
    types: card.types.map((t) => typed('CardTypeEntity', t)),
  });

/** Applique un input de création / mise à jour sur une carte (champs absents ignorés). */
function applyInput(card: CardItemFragment, input: UpdateCardInput): CardItemFragment {
  return {
    ...card,
    title: input.title ?? card.title,
    description: input.description === undefined ? card.description : input.description,
    imageUrl: input.mediaId ? findMedia(input.mediaId) : (input.imageUrl ?? card.imageUrl),
    rarity: input.rarityId ? rarityRef(findRarity(input.rarityId)) : card.rarity,
    categories: input.categoryIds ? pick(MOCK_CATEGORIES, input.categoryIds) : card.categories,
    types: input.typeIds ? pick(MOCK_TYPES, input.typeIds) : card.types,
    updatedAt: new Date().toISOString(),
  };
}

/** Réponses par nom d'opération. Ajoute une entrée ici quand une nouvelle requête apparaît. */
const RESOLVERS: Record<string, Resolver> = {
  AdminLogin: (variables) => {
    const { email, password } = variables['input'] as { email: string; password: string };
    if (email.toLowerCase() !== MOCK_ACCOUNT.email || password !== MOCK_ACCOUNT.password) {
      throw new MockError('Identifiants invalides');
    }
    return { adminLogin: { access_token: mockToken() } };
  },
  AdminMe: () => ({ adminMe }),
  DashboardCards: () => ({
    cards: cards.map(typedCard),
    rarities: rarities.map((r) => typed('RarityEntity', r)),
  }),
  CardsList: () => ({ cards: cards.map(typedCard) }),
  CardFormOptions: () => ({
    rarities: rarities.map((r) => typed('RarityEntity', r)),
    categories: MOCK_CATEGORIES.map((c) => typed('CategoryEntity', c)),
    cardTypes: MOCK_TYPES.map((t) => typed('CardTypeEntity', t)),
  }),
  CreateCard: (variables) => {
    const input = variables['input'] as CreateCardInput;
    const now = new Date().toISOString();
    const blank: CardItemFragment = {
      id: String(nextCardId++),
      title: '',
      description: null,
      imageUrl: '',
      rarity: { id: '1', name: '' },
      createdAt: now,
      updatedAt: now,
      categories: [],
      types: [],
    };
    const card = applyInput(blank, input);
    cards = [...cards, card];
    return { createCard: typedCard(card) };
  },
  UpdateCard: (variables) => {
    const card = applyInput(findCard(variables['id']), variables['input'] as UpdateCardInput);
    cards = cards.map((c) => (c.id === card.id ? card : c));
    return { updateCard: typedCard(card) };
  },
  RemoveCard: (variables) => {
    const card = findCard(variables['id']);
    cards = cards.filter((c) => c !== card);
    return { removeCard: true };
  },
  BoostersList: () => ({ boosters: boosters.map(typedBooster) }),
  CreateBooster: (variables) => {
    const input = variables['input'] as CreateBoosterInput;
    const now = new Date().toISOString();
    const booster: MockBooster = {
      ...input,
      pityGoal: input.pityGoal ?? null,
      id: String(nextBoosterId++),
      createdAt: now,
      updatedAt: now,
    };
    boosters = [...boosters, booster];
    return { createBooster: typedBooster(booster) };
  },
  UpdateBooster: (variables) => {
    const input = variables['input'] as UpdateBoosterInput;
    const current = findBooster(variables['id']);
    const booster: MockBooster = {
      ...current,
      // null is kept, like the API: it clears an optional field (pityGoal)
      ...Object.fromEntries(Object.entries(input).filter(([, value]) => value !== undefined)),
      updatedAt: new Date().toISOString(),
    };
    boosters = boosters.map((b) => (b.id === booster.id ? booster : b));
    return { updateBooster: typedBooster(booster) };
  },
  RemoveBooster: (variables) => {
    const booster = findBooster(variables['id']);
    boosters = boosters.filter((b) => b !== booster);
    boosterCards = boosterCards.filter((l) => l.boosterId !== booster.id);
    boosterRarities = boosterRarities.filter((l) => l.boosterId !== booster.id);
    return { removeBooster: true };
  },
  BoosterLinks: (variables) => {
    const booster = findBooster(variables['id']);
    return {
      booster: typed('BoosterEntity', {
        id: booster.id,
        name: booster.name,
        cards: boosterCards.filter((l) => l.boosterId === booster.id).map(typedBoosterCard),
      }),
    };
  },
  BoosterRarities: (variables) => {
    const booster = findBooster(variables['id']);
    return {
      booster: typed('BoosterEntity', {
        id: booster.id,
        name: booster.name,
        rarities: boosterRarities.filter((l) => l.boosterId === booster.id).map(typedBoosterRarity),
      }),
      rarities: rarities.map((r) => typed('RarityEntity', r)),
    };
  },
  AddRarityToBooster: (variables) => {
    const input = variables['input'] as AddRarityToBoosterInput;
    const boosterId = String(input.boosterId);
    const rarityId = String(input.rarityId);
    findBooster(boosterId);
    findRarity(rarityId);
    if (boosterRarities.some((l) => l.boosterId === boosterId && l.rarityId === rarityId)) {
      throw new MockError('Cette rareté est déjà dans le booster');
    }
    const link: MockBoosterRarity = {
      id: String(nextBoosterRarityId++),
      boosterId,
      rarityId,
      dropRate: input.dropRate,
    };
    boosterRarities = [...boosterRarities, link];
    return { addRarityToBooster: typedBoosterRarity(link) };
  },
  UpdateBoosterRarity: (variables) => {
    const input = variables['input'] as UpdateBoosterRarityInput;
    const current = findBoosterRarity(variables['id']);
    const link: MockBoosterRarity = { ...current, dropRate: input.dropRate ?? current.dropRate };
    boosterRarities = boosterRarities.map((l) => (l.id === link.id ? link : l));
    return { updateBoosterRarity: typedBoosterRarity(link) };
  },
  RemoveRarityFromBooster: (variables) => {
    const link = findBoosterRarity(variables['id']);
    boosterRarities = boosterRarities.filter((l) => l !== link);
    return { removeRarityFromBooster: true };
  },
  BoosterCardsList: (variables) => {
    const filter = (variables['filter'] ?? {}) as CardsFilterInput;
    // Comme l'API : sous-chaîne du titre sans tenir compte de la casse (accents conservés).
    const search = filter.search?.trim().toLowerCase();
    const matches = (card: CardItemFragment) =>
      (!search || card.title.toLowerCase().includes(search)) &&
      (filter.rarityId == null || Number(card.rarity.id) === filter.rarityId) &&
      (!filter.categoryIds?.length ||
        card.categories.some((c) => filter.categoryIds?.includes(Number(c.id)))) &&
      (!filter.typeIds?.length || card.types.some((t) => filter.typeIds?.includes(Number(t.id))));
    return {
      cards: cards.filter(matches).map(typedCard),
      rarities: rarities.map((r) => typed('RarityEntity', r)),
      categories: MOCK_CATEGORIES.map((c) => typed('CategoryEntity', c)),
      cardTypes: MOCK_TYPES.map((t) => typed('CardTypeEntity', t)),
    };
  },
  AddCardToBooster: (variables) => {
    const input = variables['input'] as AddCardToBoosterInput;
    const boosterId = String(input.boosterId);
    const cardId = String(input.cardId);
    findBooster(boosterId);
    findCard(cardId);
    if (boosterCards.some((l) => l.boosterId === boosterId && l.cardId === cardId)) {
      throw new MockError('Cette carte est déjà dans le booster');
    }
    const link: MockBoosterCard = {
      id: String(nextBoosterCardId++),
      boosterId,
      cardId,
      dropRate: input.dropRate,
      isBanner: input.isBanner,
    };
    boosterCards = [...boosterCards, link];
    return { addCardToBooster: typedBoosterCard(link) };
  },
  UpdateBoosterCard: (variables) => {
    const input = variables['input'] as UpdateBoosterCardInput;
    const current = findBoosterCard(variables['id']);
    const link: MockBoosterCard = {
      ...current,
      dropRate: input.dropRate ?? current.dropRate,
      isBanner: input.isBanner ?? current.isBanner,
    };
    boosterCards = boosterCards.map((l) => (l.id === link.id ? link : l));
    return { updateBoosterCard: typedBoosterCard(link) };
  },
  RemoveCardFromBooster: (variables) => {
    const link = findBoosterCard(variables['id']);
    boosterCards = boosterCards.filter((l) => l !== link);
    return { removeCardFromBooster: true };
  },
  UploadMedia: (variables) => {
    const { data, mimeType, name } = variables['input'] as UploadMediaInput;
    const id = String(nextMediaId++);
    const media = {
      url: `data:${mimeType};base64,${data}`,
      name: name?.trim() || null,
      createdAt: new Date().toISOString(),
    };
    medias.set(id, media);
    return { uploadMedia: typed('Media', { id, url: media.url }) };
  },
  MediaPage: (variables) => ({ mediasPage: mediasPage(variables) }),
  MediaPicker: (variables) => ({ mediasPage: mediasPage(variables) }),
  DeleteMedia: (variables) => {
    const url = findMedia(variables['id']);
    const used = cards.filter((c) => c.imageUrl === url);
    if (used.length) {
      throw new MockError(`Image utilisée par : ${used.map((c) => c.title).join(', ')}.`);
    }
    medias.delete(String(variables['id']));
    return { deleteMedia: true };
  },
  RaritiesList: () => ({ rarities: rarities.map((r) => typed('RarityEntity', r)) }),
  CreateRarity: (variables) => {
    const input = variables['input'] as CreateRarityInput;
    const now = new Date().toISOString();
    const rarity: RarityItemFragment = {
      id: String(nextRarityId++),
      name: input.name,
      sortOrder: input.sortOrder ?? null,
      createdAt: now,
      updatedAt: now,
    };
    rarities = [...rarities, rarity];
    return { createRarity: typed('RarityEntity', rarity) };
  },
  UpdateRarity: (variables) => {
    const input = variables['input'] as UpdateRarityInput;
    const current = findRarity(variables['id']);
    const rarity: RarityItemFragment = {
      ...current,
      name: input.name ?? current.name,
      sortOrder: input.sortOrder ?? current.sortOrder,
      updatedAt: new Date().toISOString(),
    };
    rarities = rarities.map((r) => (r.id === rarity.id ? rarity : r));
    return { updateRarity: typed('RarityEntity', rarity) };
  },
  RemoveRarity: (variables) => {
    const rarity = findRarity(variables['id']);
    if (cards.some((c) => c.rarity.id === rarity.id)) {
      throw new MockError(`La rareté « ${rarity.name} » est utilisée par des cartes`);
    }
    rarities = rarities.filter((r) => r !== rarity);
    return { removeRarity: true };
  },
};

/**
 * Remplace l'API quand `environment.mockApi` vaut true : aucune requête ne part,
 * les opérations sont résolues avec les données de fixtures.ts (avec un petit délai réseau).
 */
export function createMockLink(): ApolloLink {
  resetStore();
  const link = ++lastLink;
  return new ApolloLink(
    (operation) =>
      new Observable((observer) => {
        const timer = setTimeout(() => {
          // Une opération encore en route à la fin d'un test ne touche pas le store remis à zéro pour le
          // suivant ; elle reste sans réponse (compléter sans valeur fait lever une erreur à Apollo).
          if (link !== lastLink) return;
          const resolve = RESOLVERS[operation.operationName ?? ''];
          try {
            if (!resolve) {
              throw new MockError(
                `Opération "${operation.operationName}" non mockée (voir mock.link.ts)`,
              );
            }
            observer.next({ data: resolve(operation.variables) });
          } catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            observer.next({ errors: [{ message, extensions: { code: 'MOCK_ERROR' } }] });
          }
          observer.complete();
        }, 250);
        return () => clearTimeout(timer);
      }),
  );
}
