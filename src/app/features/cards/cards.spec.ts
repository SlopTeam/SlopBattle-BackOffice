import { ComponentFixture, TestBed } from '@angular/core/testing';
import { InMemoryCache } from '@apollo/client';
import { provideApollo } from 'apollo-angular';
import { MOCK_CARDS } from '../../core/graphql/mock/fixtures';
import { createMockLink } from '../../core/graphql/mock/mock.link';
import { NotificationService } from '../../core/notifications/notification.service';
import { useImageCropStubs } from '../../shared/image-crop/image-crop.testing';
import { CardsPage } from './cards';

describe('CardsPage (API mockée)', () => {
  const crop = useImageCropStubs();
  let fixture: ComponentFixture<CardsPage>;
  let host: HTMLElement;

  const rows = () => host.querySelectorAll('tbody tr');
  const query = <T extends Element>(selector: string) => host.querySelector<T>(selector)!;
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

  function type(input: HTMLInputElement | HTMLTextAreaElement, value: string): void {
    input.value = value;
    input.dispatchEvent(new Event('input'));
  }

  /** Simule le choix d'un fichier dans le champ image (files est en lecture seule). */
  function pickFile(file: File): void {
    const input = query<HTMLInputElement>('#card-image');
    Object.defineProperty(input, 'files', { value: [file], configurable: true });
    input.dispatchEvent(new Event('change'));
    fixture.detectChanges();
  }

  const editor = () => host.querySelector('app-image-crop-dialog');
  const editorButton = (text: string) =>
    [...editor()!.querySelectorAll('button')].find((b) => b.textContent?.includes(text))!;

  /** Choisit un fichier, puis valide le cadrage proposé par l'éditeur. */
  async function uploadImage(file: File): Promise<void> {
    pickFile(file);
    await settle(() => !!editor() && !editorButton('Valider').disabled);
    editorButton('Valider').click();
    await settle(() => !editor());
  }

  const png = () =>
    new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], 'glorbo.png', { type: 'image/png' });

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
    fixture = TestBed.createComponent(CardsPage);
    host = fixture.nativeElement;
    await settle(() => rows().length > 0);
  });

  it('lists every card, newest first', () => {
    expect(rows().length).toBe(MOCK_CARDS.length);
    expect(rows()[0].textContent).toContain('La Vaca Saturno Saturnita');
  });

  it('filters by title, ignoring case and accents', async () => {
    type(query<HTMLInputElement>('#cards-search'), 'lirili');
    await settle(() => rows().length === 1);
    expect(rows()[0].textContent).toContain('Lirilì Larilà');
  });

  it('filters by rarity and toggles the filter off on a second click', async () => {
    const goated = buttonByText('Goated');
    goated.click();
    await settle(() => rows().length === 1);
    expect(goated.getAttribute('aria-pressed')).toBe('true');

    goated.click();
    await settle(() => rows().length === MOCK_CARDS.length);
  });

  it('creates a card from the form', async () => {
    const success = vi.spyOn(TestBed.inject(NotificationService), 'success');
    buttonByText('Nouvelle carte').click();
    await settle(() => !!host.querySelector('#card-title'));

    // Formulaire vide : l'envoi est bloqué et les erreurs s'affichent.
    query<HTMLFormElement>('app-card-form-dialog form').dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    expect(host.textContent).toContain('Le titre est obligatoire.');

    type(query<HTMLInputElement>('#card-title'), 'Glorbo Fruttodrillo');
    expect(host.textContent).toContain('Une image est obligatoire.');
    await uploadImage(png());
    await settle(() => !!host.querySelector('.preview img[src^="data:image/png;base64,"]'));
    query<HTMLFormElement>('app-card-form-dialog form').dispatchEvent(new Event('submit'));

    await settle(() => !host.querySelector('app-card-form-dialog'));
    await settle(() => rows().length === MOCK_CARDS.length + 1);
    expect(rows()[0].textContent).toContain('Glorbo Fruttodrillo');
    expect(success).toHaveBeenCalledWith('Carte créée', expect.stringContaining('Glorbo'));
  });

  it('refuses an image of the wrong format or too large, before sending it', async () => {
    buttonByText('Nouvelle carte').click();
    await settle(() => !!host.querySelector('#card-image'));

    pickFile(new File(['<svg/>'], 'logo.svg', { type: 'image/svg+xml' }));
    fixture.detectChanges();
    expect(host.textContent).toContain('Format accepté : PNG, JPEG ou WebP.');

    pickFile(new File([new Uint8Array(10 * 1024 * 1024 + 1)], 'big.png', { type: 'image/png' }));
    fixture.detectChanges();
    expect(host.textContent).toContain("L'image d'origine doit faire au plus 10 Mo.");
    expect(editor()).toBeNull();
    expect(host.querySelector('.preview img')).toBeNull();
  });

  it('frames the chosen image before sending it, at 618 × 400', async () => {
    buttonByText('Nouvelle carte').click();
    await settle(() => !!host.querySelector('#card-image'));
    // Photo de 3 Mo : acceptée, seule l'image produite doit tenir dans les 2 Mo.
    pickFile(new File([new Uint8Array(3 * 1024 * 1024)], 'photo.png', { type: 'image/png' }));
    await settle(() => !!editor() && !editorButton('Valider').disabled);
    expect(host.querySelector('.preview img')).toBeNull(); // rien d'envoyé avant « Valider »

    editorButton('Valider').click();
    await settle(() => !!host.querySelector('.preview img[src^="data:image/png;base64,"]'));
    expect(crop.exported).toEqual([{ width: 618, height: 400, type: 'image/png' }]);
  });

  it('keeps the current image when the editor is cancelled', async () => {
    query<HTMLButtonElement>('button[aria-label="Modifier Trippi Troppi"]').click();
    await settle(() => !!host.querySelector('.preview img'));
    const before = query<HTMLImageElement>('.preview img').getAttribute('src');

    pickFile(png());
    await settle(() => !!editor());
    editor()!
      .querySelector('dialog')!
      .dispatchEvent(new Event('cancel', { cancelable: true }));
    fixture.detectChanges();

    expect(editor()).toBeNull();
    expect(host.querySelector('app-card-form-dialog')).not.toBeNull();
    expect(query<HTMLImageElement>('.preview img').getAttribute('src')).toBe(before);
    expect(document.activeElement).toBe(query('#card-image'));
    expect(crop.exported).toEqual([]);
  });

  // Deux formulaires, l'éditeur et la galerie : une dizaine d'allers-retours à l'API mockée (250 ms chacun).
  it('reuses an already uploaded image from the gallery', async () => {
    // A first form uploads an image, then is cancelled: the image stays in the gallery.
    buttonByText('Nouvelle carte').click();
    await settle(() => !!host.querySelector('#card-image'));
    await uploadImage(png());
    await settle(() => !!host.querySelector('.preview img[src^="data:image/png;base64,"]'));
    buttonByText('Annuler').click();
    await settle(() => !host.querySelector('app-card-form-dialog'));

    buttonByText('Nouvelle carte').click();
    await settle(() => !!host.querySelector('#card-title'));
    type(query<HTMLInputElement>('#card-title'), 'Tung Tung Sahur');
    const gallery = buttonByText('Galerie');
    gallery.click();
    await settle(() => host.querySelectorAll('app-media-picker-dialog .item').length > 0);
    // the form sent the file name with the upload
    expect(query('app-media-picker-dialog .item').getAttribute('aria-label')).toBe(
      'Choisir « glorbo.png »',
    );

    query<HTMLButtonElement>('app-media-picker-dialog .item').click();
    fixture.detectChanges();
    expect(host.querySelector('app-media-picker-dialog')).toBeNull();
    expect(host.querySelector('.preview img')?.getAttribute('src')).toMatch(
      /^data:image\/png;base64,/,
    );
    expect(document.activeElement).toBe(gallery);

    query<HTMLFormElement>('app-card-form-dialog form').dispatchEvent(new Event('submit'));
    await settle(() => !host.querySelector('app-card-form-dialog'));
    await settle(() =>
      [...rows()].some(
        (row) =>
          row.textContent?.includes('Tung Tung Sahur') &&
          !!row.querySelector('img[src^="data:image/png;base64,"]'),
      ),
    );
  }, 10_000);

  it('closes the gallery without changing the image', async () => {
    query<HTMLButtonElement>('button[aria-label="Modifier Trippi Troppi"]').click();
    await settle(() => !!host.querySelector('#card-title'));
    await settle(() => !!host.querySelector('.preview img'));
    const before = query<HTMLImageElement>('.preview img').getAttribute('src');

    const gallery = buttonByText('Galerie');
    gallery.click();
    await settle(() => !!host.querySelector('app-media-picker-dialog dialog'));
    query<HTMLButtonElement>('app-media-picker-dialog button[aria-label="Fermer"]').click();
    fixture.detectChanges();

    expect(host.querySelector('app-media-picker-dialog')).toBeNull();
    expect(host.querySelector('app-card-form-dialog')).not.toBeNull();
    expect(query<HTMLImageElement>('.preview img').getAttribute('src')).toBe(before);
    expect(document.activeElement).toBe(gallery);
  });

  it('changes the rarity of a card from the form', async () => {
    query<HTMLButtonElement>('button[aria-label="Modifier Trippi Troppi"]').click();
    await settle(() => !!host.querySelector('#card-title'));

    const radios = [...host.querySelectorAll<HTMLInputElement>('input[type="radio"]')];
    expect(radios.find((r) => r.checked)?.parentElement?.textContent).toContain('Sigma');

    const ascended = radios.find((r) => r.parentElement?.textContent?.includes('Ascended'))!;
    ascended.click();
    query<HTMLFormElement>('app-card-form-dialog form').dispatchEvent(new Event('submit'));

    await settle(() => !host.querySelector('app-card-form-dialog'));
    await settle(() =>
      [...rows()].some(
        (row) => row.textContent?.includes('Trippi Troppi') && row.textContent.includes('Ascended'),
      ),
    );
  });

  it('replaces a broken image from the edit form', async () => {
    const row = () => [...rows()].find((r) => r.textContent?.includes('Trippi Troppi'))!;
    row().querySelector('img')!.dispatchEvent(new Event('error'));
    await settle(() => !!row().querySelector('.thumb--empty'));

    query<HTMLButtonElement>('button[aria-label="Modifier Trippi Troppi"]').click();
    await settle(() => !!host.querySelector('#card-image'));
    await uploadImage(png());
    await settle(() => !!host.querySelector('.preview img[src^="data:image/png;base64,"]'));
    query<HTMLFormElement>('app-card-form-dialog form').dispatchEvent(new Event('submit'));

    await settle(() => !host.querySelector('app-card-form-dialog'));
    await settle(() => !!row().querySelector('img[src^="data:image/png;base64,"]'));
  });

  it('removes a card after confirmation', async () => {
    const before = rows().length;
    query<HTMLButtonElement>('button[aria-label="Supprimer Trippi Troppi"]').click();
    await settle(() => !!host.querySelector('app-confirm-dialog'));

    buttonByText('Supprimer').click();
    await settle(() => rows().length === before - 1);
    expect(host.textContent).not.toContain('Trippi Troppi');
    expect(host.querySelector('app-confirm-dialog')).toBeNull();
  });
});
