import { ApolloLink } from '@apollo/client';
import { Observable } from 'rxjs';
import type {
  BoosterItemFragment,
  CardItemFragment,
  CreateBoosterInput,
  CreateCardInput,
  CreateRarityInput,
  RarityItemFragment,
  UpdateBoosterInput,
  UpdateCardInput,
  UpdateRarityInput,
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
let boosters: BoosterItemFragment[] = structuredClone(MOCK_BOOSTERS);
let nextBoosterId = boosters.length + 1;

function findBooster(id: unknown): BoosterItemFragment {
  const booster = boosters.find((b) => b.id === String(id));
  if (!booster) throw new MockError(`Booster ${id} introuvable`);
  return booster;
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
    imageUrl: input.imageUrl ?? card.imageUrl,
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
  BoostersList: () => ({ boosters: boosters.map((b) => typed('BoosterEntity', b)) }),
  CreateBooster: (variables) => {
    const input = variables['input'] as CreateBoosterInput;
    const now = new Date().toISOString();
    const booster: BoosterItemFragment = {
      ...input,
      id: String(nextBoosterId++),
      createdAt: now,
      updatedAt: now,
    };
    boosters = [...boosters, booster];
    return { createBooster: typed('BoosterEntity', booster) };
  },
  UpdateBooster: (variables) => {
    const input = variables['input'] as UpdateBoosterInput;
    const current = findBooster(variables['id']);
    const booster: BoosterItemFragment = {
      ...current,
      ...Object.fromEntries(Object.entries(input).filter(([, value]) => value != null)),
      updatedAt: new Date().toISOString(),
    };
    boosters = boosters.map((b) => (b.id === booster.id ? booster : b));
    return { updateBooster: typed('BoosterEntity', booster) };
  },
  RemoveBooster: (variables) => {
    const booster = findBooster(variables['id']);
    boosters = boosters.filter((b) => b !== booster);
    return { removeBooster: true };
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
  return new ApolloLink(
    (operation) =>
      new Observable((observer) => {
        const timer = setTimeout(() => {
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
