export const environment = {
  /**
   * Mode mock : aucune requête vers l'API, le back-office tourne sur des données factices
   * (core/graphql/mock). Compte : admin@slopbattle.fr / admin. Passe à false pour utiliser l'API.
   */
  mockApi: false,
  /** URL de l'API GraphQL utilisée par Apollo. */
  graphqlUrl: 'http://localhost:3000/graphql',
};
