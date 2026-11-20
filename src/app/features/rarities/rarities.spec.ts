import { ComponentFixture, TestBed } from '@angular/core/testing';
import { InMemoryCache } from '@apollo/client';
import { provideApollo } from 'apollo-angular';
import { MOCK_RARITIES } from '../../core/graphql/mock/fixtures';
import { createMockLink } from '../../core/graphql/mock/mock.link';
import { NotificationService } from '../../core/notifications/notification.service';
import { RaritiesPage } from './rarities';

describe('RaritiesPage (API mockée)', () => {
  let fixture: ComponentFixture<RaritiesPage>;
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

  function type(input: HTMLInputElement, value: string): void {
    input.value = value;
    input.dispatchEvent(new Event('input'));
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
    fixture = TestBed.createComponent(RaritiesPage);
    host = fixture.nativeElement;
    await settle(() => rows().length > 0);
  });

  it('lists the rarities by sort order', () => {
    expect(rows().length).toBe(MOCK_RARITIES.length);
    expect(rows()[0].textContent).toContain('Mid');
  });

  it('creates a rarity from the form', async () => {
    const before = rows().length;
    const success = vi.spyOn(TestBed.inject(NotificationService), 'success');
    buttonByText('Nouvelle rareté').click();
    await settle(() => !!host.querySelector('#rarity-name'));

    // Formulaire vide : l'envoi est bloqué et l'erreur s'affiche.
    query<HTMLFormElement>('app-rarity-form-dialog form').dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    expect(host.textContent).toContain('Le nom est obligatoire.');

    type(query<HTMLInputElement>('#rarity-name'), 'Transcendant');
    type(query<HTMLInputElement>('#rarity-order'), '10');
    query<HTMLFormElement>('app-rarity-form-dialog form').dispatchEvent(new Event('submit'));

    await settle(() => !host.querySelector('app-rarity-form-dialog'));
    await settle(() => rows().length === before + 1);
    expect(rows()[rows().length - 1].textContent).toContain('Transcendant');
    expect(success).toHaveBeenCalledWith('Rareté créée', expect.stringContaining('Transcendant'));
  });

  it('renames a rarity', async () => {
    query<HTMLButtonElement>('button[aria-label="Modifier Mid"]').click();
    await settle(() => !!host.querySelector('#rarity-name'));
    expect(query<HTMLInputElement>('#rarity-name').value).toBe('Mid');

    type(query<HTMLInputElement>('#rarity-name'), 'Basique');
    query<HTMLFormElement>('app-rarity-form-dialog form').dispatchEvent(new Event('submit'));

    await settle(() => !host.querySelector('app-rarity-form-dialog'));
    await settle(() => rows()[0].textContent!.includes('Basique'));
  });

  it('removes a rarity after confirmation', async () => {
    // Les raretés de départ sont toutes utilisées par des cartes : on en crée une libre.
    buttonByText('Nouvelle rareté').click();
    await settle(() => !!host.querySelector('#rarity-name'));
    type(query<HTMLInputElement>('#rarity-name'), 'Transcendant');
    query<HTMLFormElement>('app-rarity-form-dialog form').dispatchEvent(new Event('submit'));
    await settle(() => !host.querySelector('app-rarity-form-dialog'));
    await settle(() => rows().length === MOCK_RARITIES.length + 1);

    const before = rows().length;
    query<HTMLButtonElement>('button[aria-label="Supprimer Transcendant"]').click();
    await settle(() => !!host.querySelector('app-confirm-dialog'));

    buttonByText('Supprimer').click();
    await settle(() => rows().length === before - 1);
    expect(host.textContent).not.toContain('Transcendant');
    expect(host.querySelector('app-confirm-dialog')).toBeNull();
  });
});
