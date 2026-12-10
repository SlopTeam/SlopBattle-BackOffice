import { CombinedGraphQLErrors, ServerError } from '@apollo/client/errors';

/** Session absente ou expirée : le client Apollo renvoie déjà vers la page de connexion. */
export function isUnauthenticated(error: unknown): boolean {
  return (
    (ServerError.is(error) && error.statusCode === 401) ||
    (CombinedGraphQLErrors.is(error) &&
      error.errors.some((e) => e.extensions?.['code'] === 'UNAUTHENTICATED'))
  );
}
