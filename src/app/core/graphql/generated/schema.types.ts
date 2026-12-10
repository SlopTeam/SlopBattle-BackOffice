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
  DateTime: { input: string; output: string; }
};

export type AddCardToBoosterInput = {
  boosterId: Scalars['Int']['input'];
  cardId: Scalars['Int']['input'];
  dropRate: Scalars['Int']['input'];
  isBanner: Scalars['Boolean']['input'];
};

export type AddRarityToBoosterInput = {
  boosterId: Scalars['Int']['input'];
  dropRate: Scalars['Int']['input'];
  rarityId: Scalars['Int']['input'];
};

export type AdminModel = {
  __typename?: 'AdminModel';
  email: Scalars['String']['output'];
  id: Scalars['Int']['output'];
};

export type AuthPayload = {
  __typename?: 'AuthPayload';
  access_token: Scalars['String']['output'];
};

export type BoosterCardsEntity = {
  __typename?: 'BoosterCardsEntity';
  card: Card;
  createdAt: Scalars['DateTime']['output'];
  dropRate: Scalars['Int']['output'];
  id: Scalars['ID']['output'];
  isBanner: Scalars['Boolean']['output'];
  updatedAt: Scalars['DateTime']['output'];
};

export type BoosterDraw = {
  __typename?: 'BoosterDraw';
  cards: Array<Card>;
  seed: Scalars['String']['output'];
};

export type BoosterEntity = {
  __typename?: 'BoosterEntity';
  availableFrom: Scalars['DateTime']['output'];
  availableUntil: Scalars['DateTime']['output'];
  cards: Array<BoosterCardsEntity>;
  createdAt: Scalars['DateTime']['output'];
  id: Scalars['ID']['output'];
  imageUrl: Scalars['String']['output'];
  isActive: Scalars['Boolean']['output'];
  name: Scalars['String']['output'];
  numberOfCards: Scalars['Int']['output'];
  pityGoal?: Maybe<Scalars['Int']['output']>;
  price: Scalars['Int']['output'];
  rarities: Array<BoosterRarityEntity>;
  type: Scalars['String']['output'];
  updatedAt: Scalars['DateTime']['output'];
};

export type BoosterRarityEntity = {
  __typename?: 'BoosterRarityEntity';
  createdAt: Scalars['DateTime']['output'];
  dropRate: Scalars['Int']['output'];
  id: Scalars['ID']['output'];
  rarity: RarityEntity;
  updatedAt: Scalars['DateTime']['output'];
};

export type Card = {
  __typename?: 'Card';
  categories: Array<CategoryEntity>;
  createdAt: Scalars['DateTime']['output'];
  description?: Maybe<Scalars['String']['output']>;
  id: Scalars['ID']['output'];
  /** URL of the uploaded image, or the legacy external link */
  imageUrl: Scalars['String']['output'];
  rarity: RarityEntity;
  title: Scalars['String']['output'];
  types: Array<CardTypeEntity>;
  updatedAt: Scalars['DateTime']['output'];
};

export type CardCollection = {
  __typename?: 'CardCollection';
  cards: Array<CollectionCard>;
  userId: Scalars['ID']['output'];
};

export type CardSort =
  | 'NEWEST'
  | 'RARITY_DESC'
  | 'TITLE_ASC'
  | 'TITLE_DESC';

export type CardTypeEntity = {
  __typename?: 'CardTypeEntity';
  createdAt: Scalars['DateTime']['output'];
  id: Scalars['ID']['output'];
  name: Scalars['String']['output'];
  updatedAt: Scalars['DateTime']['output'];
};

export type CardsFilterInput = {
  categoryIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  rarityId?: InputMaybe<Scalars['Int']['input']>;
  /** Case-insensitive substring of the title */
  search?: InputMaybe<Scalars['String']['input']>;
  typeIds?: InputMaybe<Array<Scalars['Int']['input']>>;
};

export type CardsPage = {
  __typename?: 'CardsPage';
  items: Array<Card>;
  /** 1-based */
  page: Scalars['Int']['output'];
  /** At least 1, even when there is no card */
  pageCount: Scalars['Int']['output'];
  pageSize: Scalars['Int']['output'];
  /** Cards matching the filter, all pages */
  total: Scalars['Int']['output'];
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

export type CreateBoosterInput = {
  availableFrom: Scalars['DateTime']['input'];
  availableUntil: Scalars['DateTime']['input'];
  imageUrl: Scalars['String']['input'];
  isActive: Scalars['Boolean']['input'];
  name: Scalars['String']['input'];
  numberOfCards: Scalars['Int']['input'];
  pityGoal?: InputMaybe<Scalars['Int']['input']>;
  price: Scalars['Int']['input'];
  type: Scalars['String']['input'];
};

export type CreateCardInput = {
  categoryIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  description?: InputMaybe<Scalars['String']['input']>;
  /** Legacy external image link, used when mediaId is not given */
  imageUrl?: InputMaybe<Scalars['String']['input']>;
  /** Image uploaded with uploadMedia; replaces imageUrl */
  mediaId?: InputMaybe<Scalars['Int']['input']>;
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

export type CreateRarityInput = {
  name: Scalars['String']['input'];
  sortOrder?: InputMaybe<Scalars['Int']['input']>;
};

export type CurrentUserModel = {
  __typename?: 'CurrentUserModel';
  email: Scalars['String']['output'];
  id: Scalars['Int']['output'];
};

export type DrawOptionsInput = {
  cardIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  maxed?: InputMaybe<Scalars['Boolean']['input']>;
  rarityId?: InputMaybe<Scalars['Int']['input']>;
  seed?: InputMaybe<Scalars['String']['input']>;
};

export type LoginInput = {
  email: Scalars['String']['input'];
  password: Scalars['String']['input'];
};

export type Media = {
  __typename?: 'Media';
  /** Number of cards using this image */
  cardCount: Scalars['Int']['output'];
  createdAt: Scalars['DateTime']['output'];
  id: Scalars['ID']['output'];
  mimeType: Scalars['String']['output'];
  /** Original file name, shown and searched in the back-office; null for images uploaded before it was kept */
  name?: Maybe<Scalars['String']['output']>;
  /** Size in bytes */
  size: Scalars['Int']['output'];
  updatedAt: Scalars['DateTime']['output'];
  url: Scalars['String']['output'];
};

export type MediaFilterInput = {
  /** Case-insensitive substring of the image name or of the title of a card using it */
  search?: InputMaybe<Scalars['String']['input']>;
  /** true: only images no card uses */
  unused?: InputMaybe<Scalars['Boolean']['input']>;
};

export type MediaSort =
  | 'NEWEST'
  | 'OLDEST';

export type MediasPage = {
  __typename?: 'MediasPage';
  items: Array<Media>;
  /** 1-based */
  page: Scalars['Int']['output'];
  /** At least 1, even when there is no image */
  pageCount: Scalars['Int']['output'];
  pageSize: Scalars['Int']['output'];
  /** Images matching the filter, all pages */
  total: Scalars['Int']['output'];
};

export type Mutation = {
  __typename?: 'Mutation';
  addCardToBooster: BoosterCardsEntity;
  addCardsInCollection: Array<UserCardsEntity>;
  addRarityToBooster: BoosterRarityEntity;
  adminLogin: AuthPayload;
  createBooster: BoosterEntity;
  createCard: Card;
  createCardType: CardTypeEntity;
  createCategory: CategoryEntity;
  createRarity: RarityEntity;
  /** Deletes an image and its file; refused while a card uses it */
  deleteMedia: Scalars['Boolean']['output'];
  deleteMyAccount: Scalars['Boolean']['output'];
  login: AuthPayload;
  openBooster: BoosterDraw;
  register: AuthPayload;
  removeBooster: Scalars['Boolean']['output'];
  removeCard: Scalars['Boolean']['output'];
  removeCardFromBooster: Scalars['Boolean']['output'];
  removeCardType: Scalars['Boolean']['output'];
  removeCardsFromCollection: Array<UserCardsEntity>;
  removeCategory: Scalars['Boolean']['output'];
  removeRarity: Scalars['Boolean']['output'];
  removeRarityFromBooster: Scalars['Boolean']['output'];
  updateBooster: BoosterEntity;
  updateBoosterCard: BoosterCardsEntity;
  updateBoosterRarity: BoosterRarityEntity;
  updateCard: Card;
  updateCardType: CardTypeEntity;
  updateCategory: CategoryEntity;
  updateMyProfile: UserProfileModel;
  updateRarity: RarityEntity;
  /** Stores an image (PNG, JPEG or WebP, 2 MB max); pass its id as mediaId to createCard/updateCard */
  uploadMedia: Media;
};


export type MutationAddCardToBoosterArgs = {
  input: AddCardToBoosterInput;
};


export type MutationAddCardsInCollectionArgs = {
  input: UpdateUserCardsInput;
};


export type MutationAddRarityToBoosterArgs = {
  input: AddRarityToBoosterInput;
};


export type MutationAdminLoginArgs = {
  input: LoginInput;
};


export type MutationCreateBoosterArgs = {
  input: CreateBoosterInput;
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


export type MutationCreateRarityArgs = {
  input: CreateRarityInput;
};


export type MutationDeleteMediaArgs = {
  id: Scalars['ID']['input'];
};


export type MutationLoginArgs = {
  input: LoginInput;
};


export type MutationOpenBoosterArgs = {
  boosterId: Scalars['ID']['input'];
};


export type MutationRegisterArgs = {
  input: RegisterInput;
};


export type MutationRemoveBoosterArgs = {
  id: Scalars['ID']['input'];
};


export type MutationRemoveCardArgs = {
  id: Scalars['ID']['input'];
};


export type MutationRemoveCardFromBoosterArgs = {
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


export type MutationRemoveRarityArgs = {
  id: Scalars['ID']['input'];
};


export type MutationRemoveRarityFromBoosterArgs = {
  id: Scalars['ID']['input'];
};


export type MutationUpdateBoosterArgs = {
  id: Scalars['ID']['input'];
  input: UpdateBoosterInput;
};


export type MutationUpdateBoosterCardArgs = {
  id: Scalars['ID']['input'];
  input: UpdateBoosterCardInput;
};


export type MutationUpdateBoosterRarityArgs = {
  id: Scalars['ID']['input'];
  input: UpdateBoosterRarityInput;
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


export type MutationUpdateRarityArgs = {
  id: Scalars['ID']['input'];
  input: UpdateRarityInput;
};


export type MutationUploadMediaArgs = {
  input: UploadMediaInput;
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
  availableBoosters: Array<BoosterEntity>;
  booster: BoosterEntity;
  boosters: Array<BoosterEntity>;
  card: Card;
  cardType: CardTypeEntity;
  cardTypes: Array<CardTypeEntity>;
  cards: Array<Card>;
  /** One page of cards; pageSize is clamped to 1..100 */
  cardsPage: CardsPage;
  categories: Array<CategoryEntity>;
  category: CategoryEntity;
  drawBooster: BoosterDraw;
  me: CurrentUserModel;
  /**
   * Every uploaded image, newest first
   * @deprecated Loads every image at once: use mediasPage (search, filter, sort, pages)
   */
  medias: Array<Media>;
  /** One page of uploaded images; pageSize is clamped to 1..100 */
  mediasPage: MediasPage;
  myCardCollection: CardCollection;
  myProfile: UserProfileModel;
  rarities: Array<RarityEntity>;
  rarity: RarityEntity;
  user: PublicUserModel;
  users: Array<PublicUserModel>;
};


export type QueryBoosterArgs = {
  id: Scalars['ID']['input'];
};


export type QueryCardArgs = {
  id: Scalars['ID']['input'];
};


export type QueryCardTypeArgs = {
  id: Scalars['ID']['input'];
};


export type QueryCardsArgs = {
  filter?: InputMaybe<CardsFilterInput>;
};


export type QueryCardsPageArgs = {
  filter?: InputMaybe<CardsFilterInput>;
  page?: Scalars['Int']['input'];
  pageSize?: Scalars['Int']['input'];
  sort?: CardSort;
};


export type QueryCategoryArgs = {
  id: Scalars['ID']['input'];
};


export type QueryDrawBoosterArgs = {
  boosterId: Scalars['ID']['input'];
  options?: InputMaybe<DrawOptionsInput>;
};


export type QueryMediasPageArgs = {
  filter?: InputMaybe<MediaFilterInput>;
  page?: Scalars['Int']['input'];
  pageSize?: Scalars['Int']['input'];
  sort?: MediaSort;
};


export type QueryMyCardCollectionArgs = {
  filter?: InputMaybe<CardsFilterInput>;
};


export type QueryRarityArgs = {
  id: Scalars['ID']['input'];
};


export type QueryUserArgs = {
  id: Scalars['Int']['input'];
};


export type QueryUsersArgs = {
  limit?: Scalars['Int']['input'];
  offset?: Scalars['Int']['input'];
};

export type RarityEntity = {
  __typename?: 'RarityEntity';
  createdAt: Scalars['DateTime']['output'];
  id: Scalars['ID']['output'];
  name: Scalars['String']['output'];
  sortOrder?: Maybe<Scalars['Int']['output']>;
  updatedAt: Scalars['DateTime']['output'];
};

export type RegisterInput = {
  email: Scalars['String']['input'];
  password: Scalars['String']['input'];
};

export type UpdateBoosterCardInput = {
  dropRate?: InputMaybe<Scalars['Int']['input']>;
  isBanner?: InputMaybe<Scalars['Boolean']['input']>;
};

export type UpdateBoosterInput = {
  availableFrom?: InputMaybe<Scalars['DateTime']['input']>;
  availableUntil?: InputMaybe<Scalars['DateTime']['input']>;
  imageUrl?: InputMaybe<Scalars['String']['input']>;
  isActive?: InputMaybe<Scalars['Boolean']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  numberOfCards?: InputMaybe<Scalars['Int']['input']>;
  pityGoal?: InputMaybe<Scalars['Int']['input']>;
  price?: InputMaybe<Scalars['Int']['input']>;
  type?: InputMaybe<Scalars['String']['input']>;
};

export type UpdateBoosterRarityInput = {
  dropRate?: InputMaybe<Scalars['Int']['input']>;
};

export type UpdateCardInput = {
  categoryIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  description?: InputMaybe<Scalars['String']['input']>;
  /** Legacy external image link, used when mediaId is not given */
  imageUrl?: InputMaybe<Scalars['String']['input']>;
  /** Image uploaded with uploadMedia; replaces imageUrl */
  mediaId?: InputMaybe<Scalars['Int']['input']>;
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

export type UpdateRarityInput = {
  name?: InputMaybe<Scalars['String']['input']>;
  sortOrder?: InputMaybe<Scalars['Int']['input']>;
};

export type UpdateUserCardsInput = {
  cardIds: Array<Scalars['Int']['input']>;
};

export type UpdateUserProfileInput = {
  avatarUrl?: InputMaybe<Scalars['String']['input']>;
  username?: InputMaybe<Scalars['String']['input']>;
};

export type UploadMediaInput = {
  /** File content, base64-encoded (2 MB max once decoded) */
  data: Scalars['String']['input'];
  /** image/png, image/jpeg or image/webp */
  mimeType: Scalars['String']['input'];
  /** Original file name, kept to find the image again */
  name?: InputMaybe<Scalars['String']['input']>;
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
