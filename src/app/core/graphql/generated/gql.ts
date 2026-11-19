/* eslint-disable */
import * as types from './graphql';
import type { TypedDocumentNode as DocumentNode } from '@graphql-typed-document-node/core';

/**
 * Map of all GraphQL operations in the project.
 *
 * This map has several performance disadvantages:
 * 1. It is not tree-shakeable, so it will include all operations in the project.
 * 2. It is not minifiable, so the string of a GraphQL query will be multiple times inside the bundle.
 * 3. It does not support dead code elimination, so it will add unused operations.
 *
 * Therefore it is highly recommended to use the babel or swc plugin for production.
 * Learn more about it here: https://the-guild.dev/graphql/codegen/plugins/presets/preset-client#reducing-bundle-size
 */
type Documents = {
    "mutation AdminLogin($input: LoginInput!) {\n  adminLogin(input: $input) {\n    access_token\n  }\n}\n\nquery AdminMe {\n  adminMe {\n    id\n    email\n  }\n}": typeof types.AdminLoginDocument,
    "fragment BoosterItem on BoosterEntity {\n  id\n  name\n  type\n  price\n  imageUrl\n  numberOfCards\n  availableFrom\n  availableUntil\n  isActive\n  createdAt\n  updatedAt\n}\n\nquery BoostersList {\n  boosters {\n    ...BoosterItem\n  }\n}\n\nmutation CreateBooster($input: CreateBoosterInput!) {\n  createBooster(input: $input) {\n    ...BoosterItem\n  }\n}\n\nmutation UpdateBooster($id: ID!, $input: UpdateBoosterInput!) {\n  updateBooster(id: $id, input: $input) {\n    ...BoosterItem\n  }\n}\n\nmutation RemoveBooster($id: ID!) {\n  removeBooster(id: $id)\n}": typeof types.BoosterItemFragmentDoc,
    "fragment CardItem on Card {\n  id\n  title\n  description\n  imageUrl\n  rarity {\n    id\n    name\n  }\n  createdAt\n  updatedAt\n  categories {\n    id\n    name\n  }\n  types {\n    id\n    name\n  }\n}\n\nquery CardsList {\n  cards {\n    ...CardItem\n  }\n}\n\nquery CardFormOptions {\n  rarities {\n    id\n    name\n    sortOrder\n  }\n  categories {\n    id\n    name\n  }\n  cardTypes {\n    id\n    name\n  }\n}\n\nmutation CreateCard($input: CreateCardInput!) {\n  createCard(input: $input) {\n    ...CardItem\n  }\n}\n\nmutation UpdateCard($id: ID!, $input: UpdateCardInput!) {\n  updateCard(id: $id, input: $input) {\n    ...CardItem\n  }\n}\n\nmutation RemoveCard($id: ID!) {\n  removeCard(id: $id)\n}": typeof types.CardItemFragmentDoc,
    "query DashboardCards {\n  cards {\n    id\n    title\n    imageUrl\n    rarity {\n      id\n      name\n    }\n    createdAt\n    categories {\n      id\n      name\n    }\n  }\n  rarities {\n    id\n    name\n    sortOrder\n  }\n}": typeof types.DashboardCardsDocument,
    "fragment RarityItem on RarityEntity {\n  id\n  name\n  sortOrder\n  createdAt\n  updatedAt\n}\n\nquery RaritiesList {\n  rarities {\n    ...RarityItem\n  }\n}\n\nmutation CreateRarity($input: CreateRarityInput!) {\n  createRarity(input: $input) {\n    ...RarityItem\n  }\n}\n\nmutation UpdateRarity($id: ID!, $input: UpdateRarityInput!) {\n  updateRarity(id: $id, input: $input) {\n    ...RarityItem\n  }\n}\n\nmutation RemoveRarity($id: ID!) {\n  removeRarity(id: $id)\n}": typeof types.RarityItemFragmentDoc,
};
const documents: Documents = {
    "mutation AdminLogin($input: LoginInput!) {\n  adminLogin(input: $input) {\n    access_token\n  }\n}\n\nquery AdminMe {\n  adminMe {\n    id\n    email\n  }\n}": types.AdminLoginDocument,
    "fragment BoosterItem on BoosterEntity {\n  id\n  name\n  type\n  price\n  imageUrl\n  numberOfCards\n  availableFrom\n  availableUntil\n  isActive\n  createdAt\n  updatedAt\n}\n\nquery BoostersList {\n  boosters {\n    ...BoosterItem\n  }\n}\n\nmutation CreateBooster($input: CreateBoosterInput!) {\n  createBooster(input: $input) {\n    ...BoosterItem\n  }\n}\n\nmutation UpdateBooster($id: ID!, $input: UpdateBoosterInput!) {\n  updateBooster(id: $id, input: $input) {\n    ...BoosterItem\n  }\n}\n\nmutation RemoveBooster($id: ID!) {\n  removeBooster(id: $id)\n}": types.BoosterItemFragmentDoc,
    "fragment CardItem on Card {\n  id\n  title\n  description\n  imageUrl\n  rarity {\n    id\n    name\n  }\n  createdAt\n  updatedAt\n  categories {\n    id\n    name\n  }\n  types {\n    id\n    name\n  }\n}\n\nquery CardsList {\n  cards {\n    ...CardItem\n  }\n}\n\nquery CardFormOptions {\n  rarities {\n    id\n    name\n    sortOrder\n  }\n  categories {\n    id\n    name\n  }\n  cardTypes {\n    id\n    name\n  }\n}\n\nmutation CreateCard($input: CreateCardInput!) {\n  createCard(input: $input) {\n    ...CardItem\n  }\n}\n\nmutation UpdateCard($id: ID!, $input: UpdateCardInput!) {\n  updateCard(id: $id, input: $input) {\n    ...CardItem\n  }\n}\n\nmutation RemoveCard($id: ID!) {\n  removeCard(id: $id)\n}": types.CardItemFragmentDoc,
    "query DashboardCards {\n  cards {\n    id\n    title\n    imageUrl\n    rarity {\n      id\n      name\n    }\n    createdAt\n    categories {\n      id\n      name\n    }\n  }\n  rarities {\n    id\n    name\n    sortOrder\n  }\n}": types.DashboardCardsDocument,
    "fragment RarityItem on RarityEntity {\n  id\n  name\n  sortOrder\n  createdAt\n  updatedAt\n}\n\nquery RaritiesList {\n  rarities {\n    ...RarityItem\n  }\n}\n\nmutation CreateRarity($input: CreateRarityInput!) {\n  createRarity(input: $input) {\n    ...RarityItem\n  }\n}\n\nmutation UpdateRarity($id: ID!, $input: UpdateRarityInput!) {\n  updateRarity(id: $id, input: $input) {\n    ...RarityItem\n  }\n}\n\nmutation RemoveRarity($id: ID!) {\n  removeRarity(id: $id)\n}": types.RarityItemFragmentDoc,
};

/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 *
 *
 * @example
 * ```ts
 * const query = gql(`query GetUser($id: ID!) { user(id: $id) { name } }`);
 * ```
 *
 * The query argument is unknown!
 * Please regenerate the types.
 */
export function gql(source: string): unknown;

/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "mutation AdminLogin($input: LoginInput!) {\n  adminLogin(input: $input) {\n    access_token\n  }\n}\n\nquery AdminMe {\n  adminMe {\n    id\n    email\n  }\n}"): (typeof documents)["mutation AdminLogin($input: LoginInput!) {\n  adminLogin(input: $input) {\n    access_token\n  }\n}\n\nquery AdminMe {\n  adminMe {\n    id\n    email\n  }\n}"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "fragment BoosterItem on BoosterEntity {\n  id\n  name\n  type\n  price\n  imageUrl\n  numberOfCards\n  availableFrom\n  availableUntil\n  isActive\n  createdAt\n  updatedAt\n}\n\nquery BoostersList {\n  boosters {\n    ...BoosterItem\n  }\n}\n\nmutation CreateBooster($input: CreateBoosterInput!) {\n  createBooster(input: $input) {\n    ...BoosterItem\n  }\n}\n\nmutation UpdateBooster($id: ID!, $input: UpdateBoosterInput!) {\n  updateBooster(id: $id, input: $input) {\n    ...BoosterItem\n  }\n}\n\nmutation RemoveBooster($id: ID!) {\n  removeBooster(id: $id)\n}"): (typeof documents)["fragment BoosterItem on BoosterEntity {\n  id\n  name\n  type\n  price\n  imageUrl\n  numberOfCards\n  availableFrom\n  availableUntil\n  isActive\n  createdAt\n  updatedAt\n}\n\nquery BoostersList {\n  boosters {\n    ...BoosterItem\n  }\n}\n\nmutation CreateBooster($input: CreateBoosterInput!) {\n  createBooster(input: $input) {\n    ...BoosterItem\n  }\n}\n\nmutation UpdateBooster($id: ID!, $input: UpdateBoosterInput!) {\n  updateBooster(id: $id, input: $input) {\n    ...BoosterItem\n  }\n}\n\nmutation RemoveBooster($id: ID!) {\n  removeBooster(id: $id)\n}"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "fragment CardItem on Card {\n  id\n  title\n  description\n  imageUrl\n  rarity {\n    id\n    name\n  }\n  createdAt\n  updatedAt\n  categories {\n    id\n    name\n  }\n  types {\n    id\n    name\n  }\n}\n\nquery CardsList {\n  cards {\n    ...CardItem\n  }\n}\n\nquery CardFormOptions {\n  rarities {\n    id\n    name\n    sortOrder\n  }\n  categories {\n    id\n    name\n  }\n  cardTypes {\n    id\n    name\n  }\n}\n\nmutation CreateCard($input: CreateCardInput!) {\n  createCard(input: $input) {\n    ...CardItem\n  }\n}\n\nmutation UpdateCard($id: ID!, $input: UpdateCardInput!) {\n  updateCard(id: $id, input: $input) {\n    ...CardItem\n  }\n}\n\nmutation RemoveCard($id: ID!) {\n  removeCard(id: $id)\n}"): (typeof documents)["fragment CardItem on Card {\n  id\n  title\n  description\n  imageUrl\n  rarity {\n    id\n    name\n  }\n  createdAt\n  updatedAt\n  categories {\n    id\n    name\n  }\n  types {\n    id\n    name\n  }\n}\n\nquery CardsList {\n  cards {\n    ...CardItem\n  }\n}\n\nquery CardFormOptions {\n  rarities {\n    id\n    name\n    sortOrder\n  }\n  categories {\n    id\n    name\n  }\n  cardTypes {\n    id\n    name\n  }\n}\n\nmutation CreateCard($input: CreateCardInput!) {\n  createCard(input: $input) {\n    ...CardItem\n  }\n}\n\nmutation UpdateCard($id: ID!, $input: UpdateCardInput!) {\n  updateCard(id: $id, input: $input) {\n    ...CardItem\n  }\n}\n\nmutation RemoveCard($id: ID!) {\n  removeCard(id: $id)\n}"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "query DashboardCards {\n  cards {\n    id\n    title\n    imageUrl\n    rarity {\n      id\n      name\n    }\n    createdAt\n    categories {\n      id\n      name\n    }\n  }\n  rarities {\n    id\n    name\n    sortOrder\n  }\n}"): (typeof documents)["query DashboardCards {\n  cards {\n    id\n    title\n    imageUrl\n    rarity {\n      id\n      name\n    }\n    createdAt\n    categories {\n      id\n      name\n    }\n  }\n  rarities {\n    id\n    name\n    sortOrder\n  }\n}"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "fragment RarityItem on RarityEntity {\n  id\n  name\n  sortOrder\n  createdAt\n  updatedAt\n}\n\nquery RaritiesList {\n  rarities {\n    ...RarityItem\n  }\n}\n\nmutation CreateRarity($input: CreateRarityInput!) {\n  createRarity(input: $input) {\n    ...RarityItem\n  }\n}\n\nmutation UpdateRarity($id: ID!, $input: UpdateRarityInput!) {\n  updateRarity(id: $id, input: $input) {\n    ...RarityItem\n  }\n}\n\nmutation RemoveRarity($id: ID!) {\n  removeRarity(id: $id)\n}"): (typeof documents)["fragment RarityItem on RarityEntity {\n  id\n  name\n  sortOrder\n  createdAt\n  updatedAt\n}\n\nquery RaritiesList {\n  rarities {\n    ...RarityItem\n  }\n}\n\nmutation CreateRarity($input: CreateRarityInput!) {\n  createRarity(input: $input) {\n    ...RarityItem\n  }\n}\n\nmutation UpdateRarity($id: ID!, $input: UpdateRarityInput!) {\n  updateRarity(id: $id, input: $input) {\n    ...RarityItem\n  }\n}\n\nmutation RemoveRarity($id: ID!) {\n  removeRarity(id: $id)\n}"];

export function gql(source: string) {
  return (documents as any)[source] ?? {};
}

export type DocumentType<TDocumentNode extends DocumentNode<any, any>> = TDocumentNode extends DocumentNode<  infer TType,  any>  ? TType  : never;