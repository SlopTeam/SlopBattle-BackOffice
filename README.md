# Slop Battle · Back-office

Back-office d'administration de Slop Battle (Angular 21).

## Prérequis

- Node.js 22 ou plus
- L'API Slop Battle lancée sur `http://localhost:3000` (sauf en mode mock)

## Démarrer

```bash
npm install
npm start
```

L'application est disponible sur http://localhost:4200.

## Mode mock

Par défaut (`mockApi: true` dans `src/environments/environment.ts`), l'application tourne sur des données factices, sans API. Compte : `admin@slopbattle.fr` / `admin`.

Pour utiliser l'API, passe `mockApi` à `false`. Il faut alors un compte admin créé côté API.

## GraphQL

Les requêtes sont écrites dans des fichiers `.graphql`. Après en avoir ajouté ou modifié une, régénère les types :

```bash
npm run codegen          # depuis l'API locale
npm run codegen:offline  # depuis graphql/schema.snapshot.graphql
```

Les fichiers générés sont dans `src/app/core/graphql/generated/` et ne doivent pas être modifiés à la main.

## Commandes utiles

```bash
npm run build   # build de production dans dist/
npm test        # tests unitaires
```

## Structure

```
src/app/
  core/       authentification, client GraphQL, code généré
  layout/     structure de page (sidebar)
  features/   pages : connexion, tableau de bord…
  shared/     composants réutilisables
```
