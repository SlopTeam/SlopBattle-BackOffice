# Slop Battle · Back-office

Back-office Angular 21 de Slop Battle : connexion admin, tableau de bord, et bientôt la gestion des cartes, boosters et joueurs.

## Démarrer

```bash
npm install
npm start          # http://localhost:4200
```

L'API doit tourner sur `http://localhost:3000`. `ng serve` proxifie `/graphql` vers elle (`proxy.conf.json`), donc pas besoin de toucher au CORS du back en dev. En prod, le back-office et l'API sont servis sur la même origine par Caddy.

## Mode mock

Tant que `mockApi: true` dans `src/environments/environment.ts`, le back-office n'appelle pas l'API : toutes les requêtes sont résolues avec des données factices (`src/app/core/graphql/mock/`). Compte : **admin@slopbattle.fr** / **admin**. Un badge « mock » s'affiche dans la sidebar. Pour brancher la vraie API, passe `mockApi` à `false`. Chaque nouvelle requête `.graphql` doit avoir sa réponse dans `mock.link.ts` pour fonctionner en mode mock.

## GraphQL (Apollo + codegen)

- Les requêtes sont écrites dans des fichiers `.graphql` à côté des features (`src/app/**/*.graphql`).
- `npm run codegen` lit le schéma sur l'API locale et régénère `src/app/core/graphql/generated/` :
  - `schema.types.ts` : tous les types du schéma (`Card`, `CreateCardInput`, `UserRole`…), à importer pour typer services, formulaires et composants ;
  - `graphql.ts` : les types de chaque requête (`DashboardCardsQuery`…) et les `XxxDocument` typés à passer à `apollo.query` / `apollo.mutate`.
- `npm run codegen:offline` fait pareil depuis `graphql/schema.snapshot.graphql`, sans API lancée.
- `graphql/schema.pending.graphql` décrit ce que le back-office attend et que l'API n'expose pas encore. Il est fusionné au schéma réel : quand le back implémente un champ, on le retire de ce fichier.

Le client Apollo (`core/graphql/apollo.provider.ts`) ajoute le JWT en `Authorization: Bearer` et renvoie vers `/login` quand l'API répond `UNAUTHENTICATED`.

## Authentification

`login(input: { email, password })` renvoie un JWT (1 h), stocké dans le localStorage. On charge ensuite `me`. Tant que `environment.requireAdminRole` vaut `false`, n'importe quel compte de l'API peut entrer. Une fois `me.role` exposé par le back, passer ce flag à `true` : seuls les comptes `ADMIN` passeront.

## Ce que le back doit exposer

| Besoin | Proposition | Utilisé par |
| --- | --- | --- |
| Rôle du compte | `enum UserRole { PLAYER ADMIN }` + `CurrentUserModel.role: UserRole!` | Login, guard |
| Stats joueurs | `adminStats: AdminStats!` avec `playersCount` et `activePlayersCount` (7 derniers jours) | Dashboard |
| Protection admin | Guard `role === ADMIN` sur `adminStats` et sur les mutations `create/update/remove*` (aujourd'hui sans aucun guard) | Tout le BO |

Le nombre de cartes vient de la requête `cards` existante. La rareté est déduite de `rarityId` (1 = Mid … 6 = Goated, comme le front) en attendant une entité `Rarity`.

## Structure

```
src/app/
  core/         auth (service, guards, jeton), graphql (client Apollo, code généré), raretés
  layout/       shell + sidebar
  features/     auth/login, dashboard, coming-soon (sections pas encore construites)
  shared/       composant d'icônes SVG
```

## Design

Même base que le front joueur : police Inter, rouge Slop (#ff0505, assombri en #c80000 pour les boutons et le texte afin de rester lisible), couleurs de rareté. Sidebar sombre, contenu clair, tuiles de stats bordées d'une couleur de rareté comme les cartes du jeu.

## Tests

```bash
npm test
```
