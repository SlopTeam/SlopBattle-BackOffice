import { CombinedGraphQLErrors, ServerError } from '@apollo/client/errors';
import { isUnauthenticated } from './unauthenticated';

describe('isUnauthenticated', () => {
  const graphQLError = (code: string) =>
    new CombinedGraphQLErrors({ errors: [{ message: 'Refusé', extensions: { code } }] });
  const serverError = (status: number) =>
    new ServerError('Response not successful', {
      response: new Response('', { status }),
      bodyText: '',
    });

  it('spots an expired or missing session', () => {
    expect(isUnauthenticated(graphQLError('UNAUTHENTICATED'))).toBe(true);
    expect(isUnauthenticated(serverError(401))).toBe(true);
  });

  it('leaves the other errors alone', () => {
    expect(isUnauthenticated(graphQLError('CONFLICT'))).toBe(false);
    expect(isUnauthenticated(serverError(500))).toBe(false);
    expect(isUnauthenticated(new Error('réseau'))).toBe(false);
  });
});
