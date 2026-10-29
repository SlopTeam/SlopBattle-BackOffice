import { CombinedGraphQLErrors, ServerError } from '@apollo/client/errors';

export interface ErrorDescription {
  title: string;
  message: string;
  details: string;
}

/** Transforme n'importe quelle erreur (API, réseau, code du BO) en texte lisible. */
export function describeError(error: unknown, operationName?: string): ErrorDescription {
  const operation = operationName ? `Opération : ${operationName}\n` : '';

  if (CombinedGraphQLErrors.is(error)) {
    return describeGraphQLErrors("Erreur de l'API", error.errors, operation);
  }

  if (ServerError.is(error)) {
    // Proxy de dev ou reverse proxy sans réponse de l'API derrière
    if (error.statusCode >= 500 && !error.bodyText.replace(/[{}\s]/g, '')) {
      return {
        title: 'API injoignable',
        message: `L'API ne répond pas (HTTP ${error.statusCode}). Vérifie qu'elle est lancée.`,
        details: operation + error.message,
      };
    }
    // Requête refusée avant exécution (HTTP 400) : le corps contient quand même des erreurs GraphQL.
    const graphQLErrors = parseGraphQLErrors(error.bodyText);
    if (graphQLErrors?.length) {
      return describeGraphQLErrors(
        `Requête GraphQL refusée (${error.statusCode})`,
        graphQLErrors,
        operation,
      );
    }
    return {
      title: `L'API a répondu ${error.statusCode}`,
      message: error.message,
      details: operation + error.bodyText,
    };
  }

  if (error instanceof TypeError && /fetch|network/i.test(error.message)) {
    return {
      title: 'API injoignable',
      message: "Impossible de contacter l'API. Vérifie qu'elle est lancée.",
      details: operation + error.message,
    };
  }

  if (error instanceof Error) {
    return {
      title: 'Erreur du back-office',
      message: error.message || error.name,
      details: operation + (error.stack ?? error.message),
    };
  }

  return { title: 'Erreur inattendue', message: String(error), details: operation };
}

interface GraphQLErrorLike {
  message?: string;
  path?: readonly (string | number)[];
  extensions?: Record<string, unknown>;
}

/** Message principal = première erreur ; détails = chaque erreur avec son code et son champ. */
function describeGraphQLErrors(
  title: string,
  errors: readonly GraphQLErrorLike[],
  operation: string,
): ErrorDescription {
  return {
    title,
    message: errors[0]?.message ?? 'Erreur GraphQL',
    details:
      operation +
      errors
        .map((e) => {
          const code = e.extensions?.['code'];
          const path = e.path?.join('.');
          return [e.message, code && `code : ${String(code)}`, path && `champ : ${path}`]
            .filter(Boolean)
            .join('\n  ');
        })
        .join('\n'),
  };
}

function parseGraphQLErrors(bodyText: string): GraphQLErrorLike[] | undefined {
  try {
    const body = JSON.parse(bodyText) as { errors?: GraphQLErrorLike[] };
    return Array.isArray(body.errors) ? body.errors : undefined;
  } catch {
    return undefined;
  }
}
