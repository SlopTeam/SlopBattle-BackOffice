# Graph Report - SlopBattle-backOffice  (2026-12-10)

## Corpus Check
- 83 files · ~138,462 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 55 file(s) not represented in the graph (top: .scss 22, (none) 18, .graphql 8)

## Summary
- 696 nodes · 1133 edges · 43 communities (27 shown, 16 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 4 edges (avg confidence: 0.83)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- generated/schema.types.ts
- auth/auth.service.ts
- generated/graphql.ts
- notifications/notification.service.ts
- package.json
- angular.json
- boosters/booster-rarities-dialog.ts
- mock/mock.link.ts
- boosters/booster-cards.ts
- corner-shortcut/corner-shortcut.ts
- boosters/booster-form-dialog.ts
- cards/card-form-dialog.ts
- cards/card-form-dialog.ts (2)
- mock/fixtures.ts
- auth/token-storage.ts
- workflows/ci.yml
- workflows/ci.yml (2)
- generated/graphql.ts (2)
- workflows/ci.yml (3)
- mock/mock.link.ts (2)
- rarities/rarities.ts
- workflows/ci.yml (4)
- boosters/boosters.ts
- cards/cards.ts
- rarities/rarity-form-dialog.ts
- workflows/ci.yml (5)
- workflows/ci.yml (6)
- workflows/ci.yml (7)
- generated/gql.ts
- generated/graphql.ts (3)
- mock/mock.link.ts (3)
- mock/mock.link.ts (4)
- boosters/booster-cards.html
- README.md
- login/login.html
- app/app.html
- mock/mock.link.ts (5)
- cards/card-form-dialog.html
- rarities/rarities.html
- environments/environment.prod.ts
- environments/environment.staging.ts
- dashboard/dashboard.html
- notifications/notification-toast.html

## God Nodes (most connected - your core abstractions)
1. `@angular/core` - 38 edges
2. `NotificationService` - 30 edges
3. `BoosterCardsPage` - 23 edges
4. `Icon` - 19 edges
5. `apollo-angular` - 18 edges
6. `@angular/router` - 16 edges
7. `BoosterRaritiesDialog` - 14 edges
8. `CardFormDialog` - 13 edges
9. `@apollo/client` - 13 edges
10. `cornerShortcut()` - 10 edges

## Surprising Connections (you probably didn't know these)
- `NavItem` --references--> `IconName`  [EXTRACTED]
  SlopBattle-backOffice/src/app/layout/sidebar/nav.ts → SlopBattle-backOffice/src/app/shared/icon/icon.ts
- `Sidebar navigation` --references--> `Login page (Connexion administrateur)`  [INFERRED]
  SlopBattle-backOffice/src/app/layout/sidebar/sidebar.html → SlopBattle-backOffice/src/app/features/auth/login/login.html
- `index.html app-root host` --references--> `App root template (Angular placeholder)`  [INFERRED]
  SlopBattle-backOffice/src/index.html → SlopBattle-backOffice/src/app/app.html
- `Boosters list page` --calls--> `Booster form dialog`  [EXTRACTED]
  SlopBattle-backOffice/src/app/features/boosters/boosters.html → SlopBattle-backOffice/src/app/features/boosters/booster-form-dialog.html
- `Layout shell` --calls--> `Sidebar navigation`  [EXTRACTED]
  SlopBattle-backOffice/src/app/layout/shell/shell.html → SlopBattle-backOffice/src/app/layout/sidebar/sidebar.html

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Booster management UI flow** — slopbattle_backoffice_src_app_features_boosters_boosters_boosters_template, slopbattle_backoffice_src_app_features_boosters_booster_form_dialog_booster_form_dialog_template, slopbattle_backoffice_src_app_features_boosters_booster_rarities_dialog_booster_rarities_dialog_template, slopbattle_backoffice_src_app_features_boosters_booster_cards_booster_cards_template [INFERRED 0.85]

## Communities (43 total, 16 thin omitted)

### Community 0 - "generated/schema.types.ts"
Cohesion: 0.02
Nodes (81): AddCardToBoosterInput, AddRarityToBoosterInput, AdminModel, AuthPayload, BoosterCardsEntity, BoosterEntity, BoosterRarityEntity, Card (+73 more)

### Community 1 - "auth/auth.service.ts"
Cohesion: 0.06
Nodes (29): @angular/common, @angular/core, @angular/router, apollo-angular, buildConfig(), App, appConfig, routes (+21 more)

### Community 2 - "generated/graphql.ts"
Cohesion: 0.03
Nodes (70): AddCardToBoosterMutation, AddCardToBoosterMutationVariables, AddRarityToBoosterMutation, AddRarityToBoosterMutationVariables, AdminLoginDocument, AdminLoginMutation, AdminLoginMutationVariables, AdminMeDocument (+62 more)

### Community 3 - "notifications/notification.service.ts"
Cohesion: 0.06
Nodes (16): @apollo/client, @apollo/client@^4.3.5, describeError(), describeGraphQLErrors(), ErrorDescription, GraphQLErrorLike, parseGraphQLErrors(), AppNotification (+8 more)

### Community 4 - "package.json"
Cohesion: 0.05
Nodes (48): @angular/build, @angular/cli, @angular/compiler, @angular/compiler-cli, @angular/platform-browser, @graphql-codegen/client-preset, @graphql-codegen/typescript, tslib (+40 more)

### Community 5 - "angular.json"
Cohesion: 0.04
Nodes (46): build, serve, test, builder, configurations, defaultConfiguration, options, cli (+38 more)

### Community 6 - "boosters/booster-rarities-dialog.ts"
Cohesion: 0.07
Nodes (25): AddCardToBoosterDocument, AddRarityToBoosterDocument, BoosterCardsListDocument, BoosterCardsListQuery, BoosterLinksDocument, BoosterRaritiesDocument, CardsFilterInput, RemoveCardFromBoosterDocument (+17 more)

### Community 7 - "mock/mock.link.ts"
Cohesion: 0.09
Nodes (22): AddCardToBoosterInput, AddRarityToBoosterInput, UpdateBoosterCardInput, UpdateBoosterInput, UpdateBoosterRarityInput, UpdateCardInput, UpdateRarityInput, UploadMediaInput (+14 more)

### Community 9 - "corner-shortcut/corner-shortcut.ts"
Cohesion: 0.14
Nodes (10): CORNER_SIZE, cornerShortcut(), inCorner(), onKeyDown(), onKeyUp(), onMouseMove(), update(), CORNER (+2 more)

### Community 10 - "boosters/booster-form-dialog.ts"
Cohesion: 0.13
Nodes (7): BoosterItemFragment, CreateBoosterDocument, CreateBoosterInput, UpdateBoosterDocument, BoosterFormDialog, NAME_MAX_LENGTH, toLocalInput()

### Community 11 - "cards/card-form-dialog.ts"
Cohesion: 0.13
Nodes (14): CardFormOptionsQuery, CreateCardDocument, CreateCardInput, MediaGalleryDocument, MediaGalleryQuery, UpdateCardDocument, UploadMediaDocument, CardImage (+6 more)

### Community 13 - "mock/fixtures.ts"
Cohesion: 0.22
Nodes (10): BOOSTERS, CARDS, MOCK_ACCOUNT, MOCK_BOOSTERS, MOCK_CARDS, MOCK_CATEGORIES, MOCK_TYPES, placeholder() (+2 more)

### Community 15 - "workflows/ci.yml"
Cohesion: 0.22
Nodes (8): concurrency, cancel-in-progress, group, env, CHANNEL, PUBLISH, jobs, name

### Community 16 - "workflows/ci.yml (2)"
Cohesion: 0.22
Nodes (9): with, cache, context, node-version, password, push, registry, tags (+1 more)

### Community 17 - "generated/graphql.ts (2)"
Cohesion: 0.25
Nodes (7): @angular/forms, @angular/forms@^21.2.0, CreateRarityDocument, CreateRarityInput, RarityItemFragment, UpdateRarityDocument, NAME_MAX_LENGTH

### Community 18 - "workflows/ci.yml (3)"
Cohesion: 0.25
Nodes (8): name, permissions, runs-on, timeout-minutes, build, permissions, contents, packages

### Community 19 - "mock/mock.link.ts (2)"
Cohesion: 0.25
Nodes (8): provideGraphql(), createMockLink(), findBooster(), findBoosterCard(), findBoosterRarity(), findCard(), MockError, resetStore()

### Community 21 - "workflows/ci.yml (4)"
Cohesion: 0.29
Nodes (7): on, pull_request, push, workflow_dispatch, paths-ignore, branches, paths-ignore

### Community 25 - "workflows/ci.yml (5)"
Cohesion: 0.33
Nodes (6): steps, steps, if, name, run, uses

### Community 26 - "workflows/ci.yml (6)"
Cohesion: 0.33
Nodes (6): if, name, needs, runs-on, timeout-minutes, deploy

### Community 27 - "workflows/ci.yml (7)"
Cohesion: 0.33
Nodes (6): CF_ACCESS_CLIENT_ID, CF_ACCESS_CLIENT_SECRET, PORTAINER_API_KEY, PORTAINER_URL, STACK_ID, env

### Community 28 - "generated/gql.ts"
Cohesion: 0.33
Nodes (3): Documents, documents, DocumentType

### Community 29 - "generated/graphql.ts (3)"
Cohesion: 0.33
Nodes (4): CardFormOptionsDocument, CardItemFragment, CardsListDocument, RemoveCardDocument

### Community 30 - "mock/mock.link.ts (3)"
Cohesion: 0.40
Nodes (6): applyInput(), findMedia(), findRarity(), pick(), rarityRef(), typedCard()

### Community 31 - "mock/mock.link.ts (4)"
Cohesion: 0.50
Nodes (4): typed(), typedBooster(), typedBoosterCard(), typedBoosterRarity()

### Community 32 - "boosters/booster-cards.html"
Cohesion: 0.50
Nodes (4): Booster cards selection page, Booster form dialog, Booster rarities (drop rate) dialog, Boosters list page

### Community 34 - "login/login.html"
Cohesion: 0.67
Nodes (3): Login page (Connexion administrateur), Layout shell, Sidebar navigation

## Knowledge Gaps
- **13 isolated node(s):** `Booster form dialog`, `App root template (Angular placeholder)`, `Login page (Connexion administrateur)`, `Booster cards selection page`, `Cards list page` (+8 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 381 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **16 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `@angular/core` connect `auth/auth.service.ts` to `notifications/notification.service.ts`, `package.json`, `boosters/booster-rarities-dialog.ts`, `corner-shortcut/corner-shortcut.ts`, `boosters/booster-form-dialog.ts`, `cards/card-form-dialog.ts`, `auth/token-storage.ts`, `generated/graphql.ts (2)`, `rarities/rarities.ts`, `generated/graphql.ts (3)`?**
  _High betweenness centrality (0.104) - this node is a cross-community bridge._
- **What connects `Booster form dialog`, `App root template (Angular placeholder)`, `Login page (Connexion administrateur)` to the rest of the system?**
  _13 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `generated/schema.types.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.024390243902439025 - nodes in this community are weakly interconnected._
- **Why does `BoosterCardsPage` connect `boosters/booster-cards.ts` to `boosters/booster-rarities-dialog.ts`?**
  _High betweenness centrality (0.039) - this node is a cross-community bridge._
- **Should `auth/auth.service.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.05582603050957481 - nodes in this community are weakly interconnected._
- **Why does `NotificationService` connect `notifications/notification.service.ts` to `auth/auth.service.ts`, `boosters/booster-rarities-dialog.ts`, `boosters/booster-form-dialog.ts`, `cards/card-form-dialog.ts`, `generated/graphql.ts (2)`, `rarities/rarities.ts`, `generated/graphql.ts (3)`?**
  _High betweenness centrality (0.031) - this node is a cross-community bridge._
- **Should `generated/graphql.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.028169014084507043 - nodes in this community are weakly interconnected._