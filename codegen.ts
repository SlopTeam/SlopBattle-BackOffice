import type { CodegenConfig } from '@graphql-codegen/cli';

/**
 * Génère les types TypeScript et les documents typés à partir du schéma de l'API.
 *
 * - `npm run codegen` lit le schéma sur l'API locale (http://localhost:3000/graphql).
 * - `npm run codegen:offline` lit le snapshot `graphql/schema.snapshot.graphql`.
 *
 * `graphql/schema.pending.graphql` ajoute ce que le back n'expose pas encore.
 */
export const schemaSource = process.env['GRAPHQL_SCHEMA'] ?? 'http://localhost:3000/graphql';

export function buildConfig(schema: string): CodegenConfig {
  return {
    schema: [schema, 'graphql/schema.pending.graphql'],
    documents: ['src/**/*.graphql'],
    ignoreNoDocuments: true,
    generates: {
      // Tous les types du schéma (objets, inputs, enums, scalaires), utilisés ou non par une requête.
      'src/app/core/graphql/generated/schema.types.ts': {
        plugins: [
          { add: { content: '/* eslint-disable */\n// Fichier généré par `npm run codegen`, ne pas modifier.' } },
          'typescript',
        ],
        config: {
          useTypeImports: true,
          enumsAsTypes: true,
          scalars: { DateTime: 'string' },
        },
      },
      'src/app/core/graphql/generated/': {
        preset: 'client',
        presetConfig: { fragmentMasking: false, gqlTagName: 'gql' },
        config: {
          useTypeImports: true,
          enumsAsTypes: true,
          scalars: { DateTime: 'string' },
        },
      },
    },
  };
}

export default buildConfig(schemaSource);
