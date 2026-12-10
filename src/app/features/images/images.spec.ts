import { ComponentFixture, TestBed } from '@angular/core/testing';
import { InMemoryCache } from '@apollo/client';
import { Apollo, provideApollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { UpdateCardDocument, UploadMediaDocument } from '../../core/graphql/generated/graphql';
import { MOCK_CARDS } from '../../core/graphql/mock/fixtures';
import { createMockLink } from '../../core/graphql/mock/mock.link';
import { NotificationService } from '../../core/notifications/notification.service';
import { useImageCropStubs } from '../../shared/image-crop/image-crop.testing';
import { ImagesPage } from './images';

const PNG = new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], 'skibidi.png', {
  type: 'image/png',
});

describe('ImagesPage (API mockée)', () => {
  const crop = useImageCropStubs();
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

  const fileInput = () => host.querySelector<HTMLInputElement>('input[type="file"]')!;
  const editor = () => host.querySelector('app-image-crop-dialog');
  const editorButton = (text: string) =>
    [...editor()!.querySelectorAll('button')].find((b) => b.textContent?.includes(text))!;

  /** Choisit un fichier avec « Ajouter une image » (files est en lecture seule). */
  function pick(file: File): void {
    Object.defineProperty(fileInput(), 'files', { value: [file], configurable: true });
    fileInput().dispatchEvent(new Event('change'));
    fixture.detectChanges();
  }

  /** Choisit un fichier, puis valide le cadrage proposé par l'éditeur. */
  async function upload(file: File): Promise<void> {
    pick(file);
    await settle(() => !!editor() && !editorButton('Valider').disabled);
    editorButton('Valider').click();
    await settle(() => !editor());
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
  const checkbox = (label: string) =>
    host.querySelector<HTMLInputElement>(`input[type="checkbox"][aria-label="${label}"]`)!;
  const selectAll = () =>
    [...host.querySelectorAll<HTMLLabelElement>('.bulk-bar label')]
      .find((l) => l.textContent!.includes('Tout sélectionner'))!
      .querySelector('input')!;
  const pagerButton = (label: string) =>
    host.querySelector<HTMLButtonElement>(`app-pager button[aria-label="${label}"]`)!;

  function check(input: HTMLInputElement): void {
    input.click();
    fixture.detectChanges();
  }

  /** Lie une image (id de l'API mockée) à une carte, sans relire la liste. */
  function useInCard(mediaId: number, card = MOCK_CARDS[0]) {
    return firstValueFrom(
      TestBed.inject(Apollo).mutate({
        mutation: UpdateCardDocument,
        variables: { id: card.id, input: { mediaId } },
      }),
    );
  }

  async function confirmSelectionDelete(): Promise<void> {
    buttonByText('Supprimer la sélection').click();
    await settle(() => !!host.querySelector('app-confirm-dialog'));
    confirmDelete();
    await settle(() => !host.querySelector('app-confirm-dialog'));
  }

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
    confirmDelete();
    await settle(() => !host.querySelector('app-confirm-dialog'));
  }

  /** « Supprimer » de la fenêtre de confirmation (pas « Supprimer la sélection », placé avant). */
  function confirmDelete(): void {
    host.querySelector<HTMLButtonElement>('app-confirm-dialog .btn--danger')!.click();
  }

  beforeAll(() => {
    // jsdom n'implémente pas les modales natives.
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
      this.open = true;
    };
    HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
      this.open = false;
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
    await upload(PNG);
    await settle(() => rows().length === 1);
    expect(rows()[0].querySelector('img')!.src).toMatch(/^data:image\/png;base64,/);
    expect(names()).toEqual(['skibidi.png']);
    expect(success).toHaveBeenCalledWith('Image ajoutée', expect.stringContaining('skibidi.png'));
  });

  it('refuses a file the API would reject, without sending it', async () => {
    const error = vi.spyOn(TestBed.inject(NotificationService), 'error');
    pick(new File(['<svg/>'], 'logo.svg', { type: 'image/svg+xml' }));
    expect(error).toHaveBeenCalledWith('Image refusée', 'Format accepté : PNG, JPEG ou WebP.');
    pick(new File([new Uint8Array(10 * 1024 * 1024 + 1)], 'huge.png', { type: 'image/png' }));
    expect(error).toHaveBeenCalledWith(
      'Image refusée',
      "L'image d'origine doit faire au plus 10 Mo.",
    );
    expect(editor()).toBeNull();
    expect(rows().length).toBe(0);
  });

  it('frames a photo over 2 Mo before sending it at 618 × 400', async () => {
    await upload(new File([new Uint8Array(8 * 1024 * 1024)], 'photo.png', { type: 'image/png' }));
    await settle(() => rows().length === 1);
    expect(crop.exported).toEqual([{ width: 618, height: 400, type: 'image/png' }]);
    expect(names()).toEqual(['photo.png']);
  });

  it('sends nothing when the editor is cancelled, and gives the focus back', async () => {
    pick(PNG);
    await settle(() => !!editor());
    editorButton('Annuler').click();
    fixture.detectChanges();
    expect(editor()).toBeNull();
    expect(document.activeElement).toBe(fileInput());

    await TestBed.inject(Apollo).client.refetchQueries({ include: ['MediaPage'] });
    fixture.detectChanges();
    expect(rows().length).toBe(0);
    expect(crop.exported).toEqual([]);
  });

  it('deletes an unused image after confirmation', async () => {
    await upload(PNG);
    await settle(() => rows().length === 1);
    await deleteFirst('skibidi.png');
    await settle(() => rows().length === 0);
  });

  // La liste n'est pas relue après le lien carte → image : le bouton reste actif et c'est l'API qui refuse.
  it('keeps an image a card uses', async () => {
    const success = vi.spyOn(TestBed.inject(NotificationService), 'success');
    const error = vi.spyOn(TestBed.inject(NotificationService), 'error');
    await upload(PNG);
    await settle(() => rows().length === 1);
    await firstValueFrom(
      TestBed.inject(Apollo).mutate({
        mutation: UpdateCardDocument,
        variables: { id: MOCK_CARDS[0].id, input: { mediaId: 1 } },
      }),
    );

    await deleteFirst('skibidi.png');
    await settle(() => rows()[0].textContent!.includes('1 carte'));
    expect(rows().length).toBe(1);
    expect(success).not.toHaveBeenCalledWith('Image supprimée');
    expect(error).toHaveBeenCalledWith(
      'Image non supprimée',
      expect.stringContaining('Image utilisée par'),
      expect.stringContaining('Opération : DeleteMedia'),
    );
  });

  it('shows how many cards use each image', async () => {
    await upload(PNG);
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
    await upload(PNG);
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

  it('splits the images into pages of 16, and steps back when the last page empties', async () => {
    await seed(...Array.from({ length: 17 }, (_, i) => `image-${i + 1}.png`));
    await settle(() => rows().length === 16);
    expect(host.querySelector('app-pager [aria-live]')!.textContent).toBe('Page 1 sur 2');
    expect(pagerButton('Page 3')).toBeNull();
    expect(pagerButton('Page 1').getAttribute('aria-current')).toBe('page');
    expect(pagerButton('Page précédente').getAttribute('aria-disabled')).toBe('true');

    pagerButton('Page 2').click();
    await settle(() => rows().length === 1);
    expect(names()).toEqual(['image-1.png']);
    expect(pagerButton('Page suivante').getAttribute('aria-disabled')).toBe('true');

    await deleteFirst('image-1.png');
    await settle(() => rows().length === 16 && !host.querySelector('app-pager'));
    expect(names()[0]).toBe('image-17.png');
  });

  it('scrolls back to the top of the list after a page change', async () => {
    await seed(...Array.from({ length: 17 }, (_, i) => `image-${i + 1}.png`));
    await settle(() => rows().length === 16);
    const panel = host.querySelector<HTMLElement>('.panel')!;
    // jsdom ne fait pas de mise en page : la liste est censée commencer au-dessus de l'écran.
    panel.getBoundingClientRect = () => ({ top: -400 }) as DOMRect;
    panel.scrollIntoView = vi.fn();

    pagerButton('Page 2').click();
    await settle(() => rows().length === 1);
    expect(panel.scrollIntoView).toHaveBeenCalledOnce();
  });

  it('deletes the selected images at once, after one confirmation', async () => {
    const success = vi.spyOn(TestBed.inject(NotificationService), 'success');
    await seed('tung.png', 'skibidi.png', 'patapim.png');
    await settle(() => rows().length === 3);
    expect(host.querySelector('.bulk-bar button')).toBeNull();

    check(checkbox('Sélectionner « tung.png »'));
    check(checkbox('Sélectionner « patapim.png »'));
    expect(host.querySelector('.bulk-bar')!.textContent).toContain('2 sélectionnées');
    expect(selectAll().indeterminate).toBe(true);

    buttonByText('Supprimer la sélection').click();
    await settle(() => !!host.querySelector('app-confirm-dialog'));
    const dialog = host.querySelector('app-confirm-dialog')!;
    expect(dialog.textContent).toContain('Supprimer ces 2 images ?');
    expect(dialog.textContent).toContain('Les 2 fichiers seront supprimés.');

    confirmDelete();
    await settle(() => !host.querySelector('app-confirm-dialog') && rows().length === 1);
    expect(names()).toEqual(['skibidi.png']);
    expect(success).toHaveBeenCalledWith('2 images supprimées');
    expect(host.querySelector('.bulk-bar')!.textContent).not.toContain('sélectionnée');
  });

  it('selects every image of the page a card does not use', async () => {
    await seed('tung.png', 'skibidi.png', 'patapim.png');
    await useInCard(2);
    await TestBed.inject(Apollo).client.refetchQueries({ include: ['MediaPage'] });
    await settle(() => rows().length === 3 && rows()[1].textContent!.includes('1 carte'));
    expect(checkbox('Sélectionner « skibidi.png »').disabled).toBe(true);
    expect(checkbox('Sélectionner « skibidi.png »').title).toBe(
      'Utilisée par 1 carte : suppression impossible',
    );

    check(selectAll());
    expect(checkbox('Sélectionner « tung.png »').checked).toBe(true);
    expect(checkbox('Sélectionner « patapim.png »').checked).toBe(true);
    expect(checkbox('Sélectionner « skibidi.png »').checked).toBe(false);
    expect(selectAll().checked).toBe(true);
    expect(host.querySelector('.bulk-bar')!.textContent).toContain('2 sélectionnées');

    check(selectAll());
    expect(host.querySelector('.bulk-bar')!.textContent).not.toContain('sélectionnée');
  });

  it('deletes what it can and reports, image by image, what a card started using meanwhile', async () => {
    const success = vi.spyOn(TestBed.inject(NotificationService), 'success');
    const error = vi.spyOn(TestBed.inject(NotificationService), 'error');
    await seed('tung.png', 'skibidi.png', 'patapim.png');
    await settle(() => rows().length === 3);
    check(selectAll());
    // la liste affichée ne le sait pas encore
    await useInCard(1);
    await useInCard(2, MOCK_CARDS[1]);

    await confirmSelectionDelete();
    await settle(() => rows().length === 2);
    expect(names()).toEqual(['skibidi.png', 'tung.png']);
    expect(success).toHaveBeenCalledWith('Image supprimée');
    expect(error).toHaveBeenCalledOnce();
    const [title, message, details] = error.mock.calls[0];
    expect(title).toBe('2 images non supprimées');
    expect(message).toContain('Image utilisée par');
    expect(details).toContain('« tung.png » : Image utilisée par');
    expect(details).toContain('« skibidi.png » : Image utilisée par');
  });

  it('keeps the selection when another image is deleted on its own', async () => {
    await seed('tung.png', 'skibidi.png', 'patapim.png');
    await settle(() => rows().length === 3);
    check(checkbox('Sélectionner « tung.png »'));
    check(checkbox('Sélectionner « skibidi.png »'));

    await deleteFirst('patapim.png');
    await settle(() => rows().length === 2);
    expect(host.querySelector('.bulk-bar')!.textContent).toContain('2 sélectionnées');
  });

  it('gives the focus back when the confirmation closes', async () => {
    await seed('tung.png', 'skibidi.png', 'patapim.png');
    await settle(() => rows().length === 3);
    check(checkbox('Sélectionner « tung.png »'));
    check(checkbox('Sélectionner « skibidi.png »'));
    const trigger = buttonByText('Supprimer la sélection');
    trigger.focus();
    trigger.click();
    await settle(() => !!host.querySelector('app-confirm-dialog'));
    buttonByText('Annuler').click();
    await settle(() => !host.querySelector('app-confirm-dialog'));
    expect(document.activeElement).toBe(trigger);

    // Après la suppression, le bouton a disparu avec la sélection : le focus va sur « Tout sélectionner ».
    trigger.click();
    await settle(() => !!host.querySelector('app-confirm-dialog'));
    confirmDelete();
    await settle(() => rows().length === 1 && !host.querySelector('app-confirm-dialog'));
    expect(document.activeElement).toBe(selectAll());

    // Plus aucune image : il reste « Ajouter une image ».
    await deleteFirst('patapim.png');
    await settle(() => rows().length === 0);
    expect(document.activeElement).toBe(fileInput());
  });

  it('clears the selection when the page, the search or the filter changes', async () => {
    await seed(...Array.from({ length: 17 }, (_, i) => `image-${i + 1}.png`));
    await settle(() => rows().length === 16);
    check(checkbox('Sélectionner « image-17.png »'));
    expect(host.querySelector('.bulk-bar')!.textContent).toContain('1 sélectionnée');

    pagerButton('Page 2').click();
    await settle(() => rows().length === 1);
    pagerButton('Page 1').click();
    await settle(() => rows().length === 16);
    expect(checkbox('Sélectionner « image-17.png »').checked).toBe(false);

    check(checkbox('Sélectionner « image-17.png »'));
    type('image');
    await settle(() => !host.querySelector('.bulk-bar')!.textContent!.includes('sélectionnée'));

    check(checkbox('Sélectionner « image-17.png »'));
    buttonByText('Non utilisées').click();
    await settle(() => !host.querySelector('.bulk-bar')!.textContent!.includes('sélectionnée'));
  });

  it('selects images from the grid too', async () => {
    await seed('tung.png', 'skibidi.png');
    await settle(() => rows().length === 2);
    host.querySelector<HTMLButtonElement>('[aria-label="Vue grille"]')!.click();
    fixture.detectChanges();

    check(checkbox('Sélectionner « tung.png »'));
    expect(host.querySelector('.tile.is-selected')!.textContent).toContain('tung.png');
    expect(host.querySelector('.bulk-bar')!.textContent).toContain('1 sélectionnée');
  });
});
