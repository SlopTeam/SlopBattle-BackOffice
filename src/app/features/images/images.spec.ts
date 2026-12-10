import { ComponentFixture, TestBed } from '@angular/core/testing';
import { InMemoryCache } from '@apollo/client';
import { Apollo, provideApollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { UpdateCardDocument } from '../../core/graphql/generated/graphql';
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

  async function deleteFirst(): Promise<void> {
    host.querySelector<HTMLButtonElement>('button[aria-label^="Supprimer l\'image"]')!.click();
    await settle(() => !!host.querySelector('app-confirm-dialog'));
    expect(host.querySelector('app-confirm-dialog')!.textContent).toContain("L'image déposée le");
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

  it('adds an image, then lists it', async () => {
    const success = vi.spyOn(TestBed.inject(NotificationService), 'success');
    upload(PNG);
    await settle(() => rows().length === 1);
    expect(rows()[0].querySelector('img')!.src).toMatch(/^data:image\/png;base64,/);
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
    await deleteFirst();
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

    await deleteFirst();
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
        refetchQueries: ['MediaList'],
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
});
