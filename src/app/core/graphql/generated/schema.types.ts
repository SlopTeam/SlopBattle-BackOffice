/* eslint-disable */
// Fichier généré par `npm run codegen`, ne pas modifier.
export type Maybe<T> = T | null;
export type InputMaybe<T> = Maybe<T>;
/** All built-in and custom scalars, mapped to their actual values */
export type Scalars = {
  ID: { input: string; output: string; }
  String: { input: string; output: string; }
  Boolean: { input: boolean; output: boolean; }
  Int: { input: number; output: number; }
  Float: { input: number; output: number; }
  /** A date-time string at UTC, such as 2019-12-03T09:54:33Z, compliant with the date-time format. */
  DateTime: { input: string; output: string; }
};

export type AdminModel = {
  __typename?: 'AdminModel';
  email: Scalars['String']['output'];
  id: Scalars['Int']['output'];
};

/** Chiffres clés du tableau de bord. Requête réservée aux admins. */
export type AdminStats = {
  __typename?: 'AdminStats';
  /** Joueurs ayant eu une activité (connexion, ouverture de booster…) sur les 7 derniers jours. */
  activePlayersCount: Scalars['Int']['output'];
  /** Nombre total de comptes joueurs créés. */
  playersCount: Scalars['Int']['output'];
};

export type AuthPayload = {
  __typename?: 'AuthPayload';
  access_token: Scalars['String']['output'];
};

export type Card = {
  __typename?: 'Card';
  categories: Array<CategoryEntity>;
  createdAt: Scalars['DateTime']['output'];
  description?: Maybe<Scalars['String']['output']>;
  id: Scalars['ID']['output'];
  /** CDN link */
  imageUrl: Scalars['String']['output'];
  rarityId: Scalars['Int']['output'];
  title: Scalars['String']['output'];
  types: Array<CardTypeEntity>;
  updatedAt: Scalars['DateTime']['output'];
};

export type CardCollection = {
  __typename?: 'CardCollection';
  cards: Array<CollectionCard>;
  userId: Scalars['ID']['output'];
};

export type CardTypeEntity = {
  __typename?: 'CardTypeEntity';
  createdAt: Scalars['DateTime']['output'];
  id: Scalars['ID']['output'];
  name: Scalars['String']['output'];
  updatedAt: Scalars['DateTime']['output'];
};

export type CategoryEntity = {
  __typename?: 'CategoryEntity';
  createdAt: Scalars['DateTime']['output'];
  id: Scalars['ID']['output'];
  /** brainrot, meme fr… */
  name: Scalars['String']['output'];
  updatedAt: Scalars['DateTime']['output'];
};

export type CollectionCard = {
  __typename?: 'CollectionCard';
  cardId: Scalars['ID']['output'];
  firstObtainedAt: Scalars['DateTime']['output'];
  quantity: Scalars['Float']['output'];
};

export type CreateCardInput = {
  categoryIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  description?: InputMaybe<Scalars['String']['input']>;
  imageUrl: Scalars['String']['input'];
  rarityId: Scalars['Int']['input'];
  title: Scalars['String']['input'];
  typeIds?: InputMaybe<Array<Scalars['Int']['input']>>;
};

export type CreateCardTypeInput = {
  name: Scalars['String']['input'];
};

export type CreateCategoryInput = {
  name: Scalars['String']['input'];
};

export type CurrentUserModel = {
  __typename?: 'CurrentUserModel';
  email: Scalars['String']['output'];
  id: Scalars['Int']['output'];
};

export type LoginInput = {
  email: Scalars['String']['input'];
  password: Scalars['String']['input'];
};

export type Mutation = {
  __typename?: 'Mutation';
  addCardsInCollection: Array<UserCardsEntity>;
  adminLogin: AuthPayload;
  createCard: Card;
  createCardType: CardTypeEntity;
  createCategory: CategoryEntity;
  deleteMyAccount: Scalars['Boolean']['output'];
  login: AuthPayload;
  register: AuthPayload;
  removeCard: Scalars['Boolean']['output'];
  removeCardType: Scalars['Boolean']['output'];
  removeCardsFromCollection: Array<UserCardsEntity>;
  removeCategory: Scalars['Boolean']['output'];
  updateCard: Card;
  updateCardType: CardTypeEntity;
  updateCategory: CategoryEntity;
  updateMyProfile: UserProfileModel;
};


export type MutationAddCardsInCollectionArgs = {
  input: UpdateUserCardsInput;
};


export type MutationAdminLoginArgs = {
  input: LoginInput;
};


export type MutationCreateCardArgs = {
  input: CreateCardInput;
};


export type MutationCreateCardTypeArgs = {
  input: CreateCardTypeInput;
};


export type MutationCreateCategoryArgs = {
  input: CreateCategoryInput;
};


export type MutationLoginArgs = {
  input: LoginInput;
};


export type MutationRegisterArgs = {
  input: RegisterInput;
};


export type MutationRemoveCardArgs = {
  id: Scalars['ID']['input'];
};


export type MutationRemoveCardTypeArgs = {
  id: Scalars['ID']['input'];
};


export type MutationRemoveCardsFromCollectionArgs = {
  input: UpdateUserCardsInput;
};


export type MutationRemoveCategoryArgs = {
  id: Scalars['ID']['input'];
};


export type MutationUpdateCardArgs = {
  id: Scalars['ID']['input'];
  input: UpdateCardInput;
};


export type MutationUpdateCardTypeArgs = {
  id: Scalars['ID']['input'];
  input: UpdateCardTypeInput;
};


export type MutationUpdateCategoryArgs = {
  id: Scalars['ID']['input'];
  input: UpdateCategoryInput;
};


export type MutationUpdateMyProfileArgs = {
  input: UpdateUserProfileInput;
};

export type PublicUserModel = {
  __typename?: 'PublicUserModel';
  avatarUrl?: Maybe<Scalars['String']['output']>;
  coins: Scalars['Int']['output'];
  createdAt: Scalars['DateTime']['output'];
  id: Scalars['Int']['output'];
  username?: Maybe<Scalars['String']['output']>;
};

export type Query = {
  __typename?: 'Query';
  adminMe: AdminModel;
  adminStats: AdminStats;
  card: Card;
  cardType: CardTypeEntity;
  cardTypes: Array<CardTypeEntity>;
  cards: Array<Card>;
  categories: Array<CategoryEntity>;
  category: CategoryEntity;
  hello: Scalars['String']['output'];
  me: CurrentUserModel;
  myCardCollection: CardCollection;
  myProfile: UserProfileModel;
  user: PublicUserModel;
  users: Array<PublicUserModel>;
};


export type QueryCardArgs = {
  id: Scalars['ID']['input'];
};


export type QueryCardTypeArgs = {
  id: Scalars['ID']['input'];
};


export type QueryCategoryArgs = {
  id: Scalars['ID']['input'];
};


export type QueryUserArgs = {
  id: Scalars['Int']['input'];
};


export type QueryUsersArgs = {
  limit?: Scalars['Int']['input'];
  offset?: Scalars['Int']['input'];
};

export type RegisterInput = {
  email: Scalars['String']['input'];
  password: Scalars['String']['input'];
};

export type UpdateCardInput = {
  categoryIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  description?: InputMaybe<Scalars['String']['input']>;
  imageUrl?: InputMaybe<Scalars['String']['input']>;
  rarityId?: InputMaybe<Scalars['Int']['input']>;
  title?: InputMaybe<Scalars['String']['input']>;
  typeIds?: InputMaybe<Array<Scalars['Int']['input']>>;
};

export type UpdateCardTypeInput = {
  name?: InputMaybe<Scalars['String']['input']>;
};

export type UpdateCategoryInput = {
  name?: InputMaybe<Scalars['String']['input']>;
};

export type UpdateUserCardsInput = {
  cardIds: Array<Scalars['Int']['input']>;
};

export type UpdateUserProfileInput = {
  avatarUrl?: InputMaybe<Scalars['String']['input']>;
  username?: InputMaybe<Scalars['String']['input']>;
};

export type UserCardsEntity = {
  __typename?: 'UserCardsEntity';
  card: Card;
  createdAt: Scalars['DateTime']['output'];
  firstObtainedAt: Scalars['DateTime']['output'];
  id: Scalars['ID']['output'];
  quantity: Scalars['Int']['output'];
  updatedAt: Scalars['DateTime']['output'];
};

export type UserProfileModel = {
  __typename?: 'UserProfileModel';
  avatarUrl?: Maybe<Scalars['String']['output']>;
  coins: Scalars['Int']['output'];
  createdAt: Scalars['DateTime']['output'];
  email: Scalars['String']['output'];
  id: Scalars['Int']['output'];
  username?: Maybe<Scalars['String']['output']>;
};
