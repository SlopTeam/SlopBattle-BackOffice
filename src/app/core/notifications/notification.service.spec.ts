import { CombinedGraphQLErrors, ServerError } from '@apollo/client/errors';
import { NotificationService } from './notification.service';

describe('NotificationService', () => {
  let service: NotificationService;

  beforeEach(() => {
    service = new NotificationService();
  });

  it('adds a notification with the default duration of its kind', () => {
    service.success('Enregistré');
    service.error('Oups', 'Ça a cassé');

    const [success, error] = service.notifications();
    expect(success).toMatchObject({ kind: 'success', title: 'Enregistré', duration: 4000 });
    expect(error).toMatchObject({ kind: 'error', message: 'Ça a cassé', duration: 8000 });
  });

  it('groups identical notifications instead of stacking them', () => {
    service.error('Oups', 'Pareil');
    service.error('Oups', 'Pareil');

    expect(service.notifications()).toHaveLength(1);
    expect(service.notifications()[0].count).toBe(2);
  });

  it('keeps only the 5 most recent notifications', () => {
    for (let i = 1; i <= 7; i++) service.info(`Info ${i}`);

    expect(service.notifications().map((n) => n.title)).toEqual([
      'Info 3',
      'Info 4',
      'Info 5',
      'Info 6',
      'Info 7',
    ]);
  });

  it('dismisses by id', () => {
    const id = service.warning('Attention');
    service.dismiss(id);
    expect(service.notifications()).toEqual([]);
  });

  it('describes a GraphQL error from the API', () => {
    const error = new CombinedGraphQLErrors({
      errors: [{ message: 'Carte introuvable', extensions: { code: 'NOT_FOUND' }, path: ['card'] }],
    });

    service.fromError(error, 'Card');

    expect(service.notifications()[0]).toMatchObject({
      kind: 'error',
      title: "Erreur de l'API",
      message: 'Carte introuvable',
    });
    expect(service.notifications()[0].details).toContain('code : NOT_FOUND');
    expect(service.notifications()[0].details).toContain('Opération : Card');
  });

  it('describes an error thrown by the back-office itself', () => {
    service.fromError(new Error('undefined is not a function'));

    expect(service.notifications()[0]).toMatchObject({
      title: 'Erreur du back-office',
      message: 'undefined is not a function',
    });
  });

  it('reports an unreachable API when the proxy answers 5xx with no body', () => {
    const error = new ServerError('Response not successful', {
      response: new Response('', { status: 502 }),
      bodyText: '',
    });

    service.fromError(error);

    expect(service.notifications()[0].title).toBe('API injoignable');
  });
});
