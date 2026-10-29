export const environment = {
  /**
   * Mode mock : aucune requête vers l'API, le back-office tourne sur des données factices
   * (core/graphql/mock). Compte : admin@slopbattle.fr / admin. Passe à false pour utiliser l'API.
   */
  mockApi: true,
  /**
   * Même origine partout : en dev, `ng serve` proxifie /graphql vers localhost:3000
   * (proxy.conf.json), en prod Caddy route /graphql vers l'API.
   */
  graphqlUrl: '/graphql',
  /**
   * Passe à true quand l'API expose `me.role` : seuls les comptes ADMIN pourront se connecter.
   * Tant que c'est false, n'importe quel compte de l'API peut ouvrir le back-office.
   */
  requireAdminRole: false,
};
