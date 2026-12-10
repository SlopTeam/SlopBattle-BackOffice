import { ApolloClient, ApolloLink, InMemoryCache } from '@apollo/client';
import { MediaPageDocument, UploadMediaDocument } from '../generated/graphql';
import { createMockLink } from './mock.link';

describe('createMockLink', () => {
  const client = (link: ApolloLink) => new ApolloClient({ link, cache: new InMemoryCache() });

  // Un test fini avec une mutation encore en route ne doit pas fausser le test suivant.
  it('leaves what an older link still has in flight unanswered once a new one resets the store', async () => {
    let answered = false;
    void client(createMockLink())
      .mutate({
        mutation: UploadMediaDocument,
        variables: { input: { data: 'AA==', mimeType: 'image/png', name: 'late.png' } },
      })
      .finally(() => (answered = true));

    // Partie après la mutation : son délai réseau est déjà écoulé quand la requête répond.
    const { data } = await client(createMockLink()).query({
      query: MediaPageDocument,
      variables: { page: 1, pageSize: 24, sort: 'NEWEST' },
    });
    expect(data?.mediasPage.total).toBe(0);
    expect(answered).toBe(false);
  });
});
