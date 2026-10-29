export const environment = {
  /**
   * Mode mock : aucune requête vers l'API, le back-office tourne sur des données factices
   * (core/graphql/mock). Compte : admin@slopbattle.fr / admin. Passe à false pour utiliser l'API.
  */  
  mockApi: false,
  /**
   * Même origine partout : en dev, `ng serve` proxifie /graphql vers localhost:3000
   * (proxy.conf.json), en prod Caddy route /graphql vers l'API.
   */
  graphqlUrl: '/graphql',
};
