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
import { NotificationService } from '../notifications/notification.service';
import { createMockLink } from './mock/mock.link';

/**
 * Client Apollo : ajoute le JWT admin, renvoie au login quand l'API le refuse
 * et affiche les autres erreurs en notification.
 */
export function provideGraphql(): Provider {
  return provideApollo(() => {
    const httpLink = inject(HttpLink);
    const tokens = inject(TokenStorage);
    const router = inject(Router);
    const notifications = inject(NotificationService);

    const auth = new SetContextLink((prevContext) => {
      const token = tokens.get();
      if (!token) return {};
      return { headers: { ...prevContext.headers, Authorization: `Bearer ${token}` } };
    });

    const errors = new ErrorLink(({ error, operation }) => {
      // Le login affiche ses erreurs dans le formulaire (mauvais mot de passe = UNAUTHENTICATED aussi).
      if (operation.operationName === 'AdminLogin') return;

      const isUnauthenticated =
        (ServerError.is(error) && error.statusCode === 401) ||
        (CombinedGraphQLErrors.is(error) &&
          error.errors.some((e) => e.extensions?.['code'] === 'UNAUTHENTICATED'));
      if (isUnauthenticated) {
        // La page de login affiche déjà « session expirée ».
        tokens.clear();
        void router.navigate(['/login'], { queryParams: { expired: 1 } });
        return;
      }

      // Une requête peut gérer ses erreurs elle-même : context: { silent: true }.
      if (!operation.getContext()['silent']) {
        notifications.fromError(error, operation.operationName);
      }
    });

    return {
      link: ApolloLink.from(
        environment.mockApi
          ? [errors, createMockLink()]
          : [errors, auth, httpLink.create({ uri: environment.graphqlUrl })],
      ),
      cache: new InMemoryCache(),
      defaultOptions: {
        watchQuery: { fetchPolicy: 'cache-and-network' },
      },
    };
  });
}
