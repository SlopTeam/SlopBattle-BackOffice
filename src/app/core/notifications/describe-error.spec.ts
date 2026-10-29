import { CombinedGraphQLErrors, ServerError } from '@apollo/client/errors';
import { describeError } from './describe-error';

describe('describeError', () => {
  it('shows the first GraphQL error with code and field in the details', () => {
    const error = new CombinedGraphQLErrors({
      data: null,
      errors: [
        {
          message: "Card not found ('9999')",
          path: ['updateCard'],
          extensions: { code: 'INTERNAL_SERVER_ERROR' },
        },
      ],
    });

    const result = describeError(error, 'UpdateCard');

    expect(result.title).toBe("Erreur de l'API");
    expect(result.message).toBe("Card not found ('9999')");
    expect(result.details).toContain('Opération : UpdateCard');
    expect(result.details).toContain('code : INTERNAL_SERVER_ERROR');
    expect(result.details).toContain('champ : updateCard');
  });

  it('reads the GraphQL errors of a refused request (HTTP 400)', () => {
    const body = JSON.stringify({
      errors: [
        {
          message: 'Cannot query field "nope" on type "Card".',
          extensions: { code: 'GRAPHQL_VALIDATION_FAILED' },
        },
      ],
    });
    const error = new ServerError('Response not successful', {
      response: new Response(body, { status: 400 }),
      bodyText: body,
    });

    const result = describeError(error, 'CardsList');

    expect(result.title).toBe('Requête GraphQL refusée (400)');
    expect(result.message).toBe('Cannot query field "nope" on type "Card".');
    expect(result.details).toContain('code : GRAPHQL_VALIDATION_FAILED');
    expect(result.details).not.toContain('{"errors"');
  });

  it('reports an unreachable API when the proxy answers 500 with an empty body', () => {
    const error = new ServerError('Response not successful', {
      response: new Response('', { status: 500 }),
      bodyText: '',
    });

    expect(describeError(error).title).toBe('API injoignable');
  });
});
