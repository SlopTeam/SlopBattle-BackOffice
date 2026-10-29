import { ApolloLink } from '@apollo/client';
import { Observable } from 'rxjs';
import { MOCK_ACCOUNT, MOCK_ADMIN_STATS, MOCK_CARDS } from './fixtures';

type Resolver = (variables: Record<string, unknown>) => Record<string, unknown>;

class MockError extends Error {}

/** JWT factice (non signé) valable 8 h, pour que TokenStorage le considère valide. */
function mockToken(): string {
  const encode = (value: object) =>
    btoa(JSON.stringify(value)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
  const exp = Math.floor(Date.now() / 1000) + 8 * 3600;
  return `${encode({ alg: 'none', typ: 'JWT' })}.${encode({ sub: MOCK_ACCOUNT.id, exp })}.mock`;
}

const me = { id: MOCK_ACCOUNT.id, email: MOCK_ACCOUNT.email, role: MOCK_ACCOUNT.role };

/** Réponses par nom d'opération. Ajoute une entrée ici quand une nouvelle requête apparaît. */
const RESOLVERS: Record<string, Resolver> = {
  Login: (variables) => {
    const { email, password } = variables['input'] as { email: string; password: string };
    if (email.toLowerCase() !== MOCK_ACCOUNT.email || password !== MOCK_ACCOUNT.password) {
      throw new MockError('Identifiants invalides');
    }
    return { login: { access_token: mockToken() } };
  },
  Me: () => ({ me }),
  AdminMe: () => ({ me }),
  DashboardCards: () => ({ cards: MOCK_CARDS }),
  DashboardPlayers: () => ({ adminStats: MOCK_ADMIN_STATS }),
};

/**
 * Remplace l'API quand `environment.mockApi` vaut true : aucune requête ne part,
 * les opérations sont résolues avec les données de fixtures.ts (avec un petit délai réseau).
 */
export function createMockLink(): ApolloLink {
  return new ApolloLink(
    (operation) =>
      new Observable((observer) => {
        const timer = setTimeout(() => {
          const resolve = RESOLVERS[operation.operationName ?? ''];
          try {
            if (!resolve) {
              throw new MockError(
                `Opération "${operation.operationName}" non mockée (voir mock.link.ts)`,
              );
            }
            observer.next({ data: resolve(operation.variables) });
          } catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            observer.next({ errors: [{ message, extensions: { code: 'MOCK_ERROR' } }] });
          }
          observer.complete();
        }, 250);
        return () => clearTimeout(timer);
      }),
  );
}
