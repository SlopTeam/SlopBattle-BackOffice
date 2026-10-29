import { inject, type Provider } from '@angular/core';
import { Router } from '@angular/router';
import { ApolloLink, InMemoryCache } from '@apollo/client';
import { CombinedGraphQLErrors, ServerError } from '@apollo/client/errors';
import { SetContextLink } from '@apollo/client/link/context';
import { ErrorLink } from '@apollo/client/link/error';
import { provideApollo } from 'apollo-angular';
import { HttpLink } from 'apollo-angular/http';
import { environment } from '../../../environments/environment';
import { TokenStorage } from '../auth/token-storage';
import { createMockLink } from './mock/mock.link';

/** Client Apollo : ajoute le JWT admin et renvoie au login quand l'API le refuse. */
export function provideGraphql(): Provider {
  return provideApollo(() => {
    const httpLink = inject(HttpLink);
    const tokens = inject(TokenStorage);
    const router = inject(Router);

    const auth = new SetContextLink((prevContext) => {
      const token = tokens.get();
      if (!token) return {};
      return { headers: { ...prevContext.headers, Authorization: `Bearer ${token}` } };
    });

    const unauthorized = new ErrorLink(({ error, operation }) => {
      const isUnauthenticated =
        (ServerError.is(error) && error.statusCode === 401) ||
        (CombinedGraphQLErrors.is(error) &&
          error.errors.some((e) => e.extensions?.['code'] === 'UNAUTHENTICATED'));
      // Le login gère lui-même ses erreurs (mauvais mot de passe = UNAUTHENTICATED aussi).
      if (isUnauthenticated && operation.operationName !== 'AdminLogin') {
        tokens.clear();
        void router.navigate(['/login'], { queryParams: { expired: 1 } });
      }
    });

    return {
      link: environment.mockApi
        ? createMockLink()
        : ApolloLink.from([unauthorized, auth, httpLink.create({ uri: environment.graphqlUrl })]),
      cache: new InMemoryCache(),
      defaultOptions: {
        watchQuery: { fetchPolicy: 'cache-and-network' },
      },
    };
  });
}
