import { ComponentFixture, TestBed } from '@angular/core/testing';
import { InMemoryCache } from '@apollo/client';
import { Apollo, provideApollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { UpdateCardDocument, UploadMediaDocument } from '../../core/graphql/generated/graphql';
import { MOCK_CARDS } from '../../core/graphql/mock/fixtures';
import { createMockLink } from '../../core/graphql/mock/mock.link';
import { NotificationService } from '../../core/notifications/notification.service';
import { ImagesPage } from './images';

const PNG = new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], 'skibidi.png', {
  type: 'image/png',
});

describe('ImagesPage (API mockée)', () => {
  let fixture: ComponentFixture<ImagesPage>;
  let host: HTMLElement;

  const rows = () => host.querySelectorAll('tbody tr');
  const buttonByText = (text: string) =>
    [...host.querySelectorAll('button')].find((b) => b.textContent?.includes(text))!;

  async function settle(predicate: () => boolean): Promise<void> {
    await vi.waitFor(
      () => {
        fixture.detectChanges();
        if (!predicate()) throw new Error('pas encore');
      },
      { timeout: 3000, interval: 50 },
    );
  }

  function upload(file: File): void {
    const input = host.querySelector<HTMLInputElement>('input[type="file"]')!;
    Object.defineProperty(input, 'files', { value: [file], configurable: true });
    input.dispatchEvent(new Event('change'));
  }

  /** Dépose des images directement dans l'API mockée (ids dans l'ordre donné), puis relit la page. */
  async function seed(...names: string[]): Promise<void> {
    const apollo = TestBed.inject(Apollo);
    await Promise.all(
      names.map((name, index) =>
        firstValueFrom(
          apollo.mutate({
            mutation: UploadMediaDocument,
            variables: {
              input: { data: btoa(String.fromCharCode(index)), mimeType: 'image/png', name },
            },
          }),
        ),
      ),
    );
    await apollo.client.refetchQueries({ include: ['MediaPage'] });
  }

  const names = () => [...rows()].map((row) => row.querySelector('.name')!.textContent!.trim());

  function type(text: string): void {
    const input = host.querySelector<HTMLInputElement>('input[type="search"]')!;
    input.value = text;
    input.dispatchEvent(new Event('input'));
  }

  async function deleteFirst(name: string): Promise<void> {
    host.querySelector<HTMLButtonElement>(`button[aria-label="Supprimer « ${name} »"]`)!.click();
    await settle(() => !!host.querySelector('app-confirm-dialog'));
    expect(host.querySelector('app-confirm-dialog')!.textContent).toContain(
      `Le fichier de « ${name} » sera supprimé.`,
    );
    buttonByText('Supprimer').click();
    await settle(() => !host.querySelector('app-confirm-dialog'));
  }

  beforeAll(() => {
    // jsdom n'implémente pas les modales natives.
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
      this.open = true;
    };
  });

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [provideApollo(() => ({ link: createMockLink(), cache: new InMemoryCache() }))],
    });
    fixture = TestBed.createComponent(ImagesPage);
    host = fixture.nativeElement;
    await settle(() => host.textContent!.includes('Aucune image'));
  });

  it('adds an image with its file name, then lists it', async () => {
    const success = vi.spyOn(TestBed.inject(NotificationService), 'success');
    upload(PNG);
    await settle(() => rows().length === 1);
    expect(rows()[0].querySelector('img')!.src).toMatch(/^data:image\/png;base64,/);
    expect(names()).toEqual(['skibidi.png']);
    expect(success).toHaveBeenCalledWith('Image ajoutée', expect.stringContaining('skibidi.png'));
  });

  it('refuses a file the API would reject, without sending it', async () => {
    const error = vi.spyOn(TestBed.inject(NotificationService), 'error');
    upload(new File(['<svg/>'], 'logo.svg', { type: 'image/svg+xml' }));
    expect(error).toHaveBeenCalledWith('Image refusée', 'Format accepté : PNG, JPEG ou WebP.');
    fixture.detectChanges();
    expect(rows().length).toBe(0);
  });

  it('deletes an unused image after confirmation', async () => {
    upload(PNG);
    await settle(() => rows().length === 1);
    await deleteFirst('skibidi.png');
    await settle(() => rows().length === 0);
  });

  // La liste n'est pas relue après le lien carte → image : le bouton reste actif et c'est l'API qui refuse.
  it('keeps an image a card uses', async () => {
    const success = vi.spyOn(TestBed.inject(NotificationService), 'success');
    upload(PNG);
    await settle(() => rows().length === 1);
    await firstValueFrom(
      TestBed.inject(Apollo).mutate({
        mutation: UpdateCardDocument,
        variables: { id: MOCK_CARDS[0].id, input: { mediaId: 1 } },
      }),
    );

    await deleteFirst('skibidi.png');
    fixture.detectChanges();
    expect(rows().length).toBe(1);
    expect(success).not.toHaveBeenCalledWith('Image supprimée');
  });

  it('shows how many cards use each image', async () => {
    upload(PNG);
    await settle(() => rows().length === 1);
    expect(rows()[0].textContent).toContain('Aucune carte');

    await firstValueFrom(
      TestBed.inject(Apollo).mutate({
        mutation: UpdateCardDocument,
        variables: { id: MOCK_CARDS[0].id, input: { mediaId: 1 } },
        refetchQueries: ['MediaPage'],
      }),
    );
    await settle(() => rows()[0].textContent!.includes('1 carte'));
    const remove = rows()[0].querySelector<HTMLButtonElement>('button[aria-label^="Supprimer"]')!;
    expect(remove.disabled).toBe(true);
    expect(remove.title).toBe('Utilisée par 1 carte : suppression impossible');
  });

  it('switches between list (default) and grid', async () => {
    upload(PNG);
    await settle(() => rows().length === 1);
    expect(host.querySelector('[aria-label="Vue liste"]')!.getAttribute('aria-pressed')).toBe(
      'true',
    );

    host.querySelector<HTMLButtonElement>('[aria-label="Vue grille"]')!.click();
    fixture.detectChanges();
    expect(host.querySelector('table')).toBeNull();
    expect(host.querySelectorAll('.tile').length).toBe(1);
    expect(host.querySelector('.tile')!.textContent).toContain('Aucune carte');
  });

  it('searches while typing, on the file name or the title of a card using the image', async () => {
    await seed('tung.png', 'skibidi.png', 'patapim.png');
    await settle(() => rows().length === 3);
    await firstValueFrom(
      TestBed.inject(Apollo).mutate({
        mutation: UpdateCardDocument,
        variables: { id: MOCK_CARDS[0].id, input: { mediaId: 2 } }, // Tralalero Tralala
      }),
    );

    type('TUNG');
    await settle(() => names().join() === 'tung.png');
    expect(host.querySelector('.subtitle')!.textContent).toContain('1 image trouvée');

    type('tralalero');
    await settle(() => names().join() === 'skibidi.png');
  });

  it('keeps only the unused images, and offers to clear the filters when nothing matches', async () => {
    await seed('tung.png', 'skibidi.png');
    await settle(() => rows().length === 2);
    await firstValueFrom(
      TestBed.inject(Apollo).mutate({
        mutation: UpdateCardDocument,
        variables: { id: MOCK_CARDS[0].id, input: { mediaId: 1 } },
      }),
    );

    const unused = buttonByText('Non utilisées');
    unused.click();
    await settle(() => names().join() === 'skibidi.png');
    expect(unused.getAttribute('aria-pressed')).toBe('true');

    type('tung');
    await settle(() => host.textContent!.includes('Aucune image ne correspond à ces filtres.'));
    buttonByText('Effacer les filtres').click();
    await settle(() => rows().length === 2);
    expect(unused.getAttribute('aria-pressed')).toBe('false');
  });

  it('sorts by upload date, newest first by default', async () => {
    await seed('first.png', 'second.png');
    await settle(() => rows().length === 2);
    expect(names()).toEqual(['second.png', 'first.png']);

    const sort = host.querySelector<HTMLSelectElement>('select')!;
    sort.value = 'OLDEST';
    sort.dispatchEvent(new Event('change'));
    await settle(() => names()[0] === 'first.png');
  });

  it('splits the images into pages of 24, and steps back when the last page empties', async () => {
    await seed(...Array.from({ length: 25 }, (_, i) => `image-${i + 1}.png`));
    await settle(() => rows().length === 24);
    expect(host.querySelector('.pager')!.textContent).toContain('Page 1 sur 2');
    expect(buttonByText('Précédente').disabled).toBe(true);

    buttonByText('Suivante').click();
    await settle(() => rows().length === 1);
    expect(names()).toEqual(['image-1.png']);
    expect(buttonByText('Suivante').disabled).toBe(true);

    await deleteFirst('image-1.png');
    await settle(() => rows().length === 24 && !host.querySelector('.pager'));
    expect(names()[0]).toBe('image-25.png');
  });
});
