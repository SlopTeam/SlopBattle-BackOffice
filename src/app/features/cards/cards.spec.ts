import { ComponentFixture, TestBed } from '@angular/core/testing';
import { InMemoryCache } from '@apollo/client';
import { provideApollo } from 'apollo-angular';
import { MOCK_CARDS } from '../../core/graphql/mock/fixtures';
import { createMockLink } from '../../core/graphql/mock/mock.link';
import { NotificationService } from '../../core/notifications/notification.service';
import { CardsPage } from './cards';

describe('CardsPage (API mockée)', () => {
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
    type(query<HTMLInputElement>('#card-image'), 'https://cdn.example.com/glorbo.png');
    query<HTMLFormElement>('app-card-form-dialog form').dispatchEvent(new Event('submit'));

    await settle(() => !host.querySelector('app-card-form-dialog'));
    await settle(() => rows().length === MOCK_CARDS.length + 1);
    expect(rows()[0].textContent).toContain('Glorbo Fruttodrillo');
    expect(success).toHaveBeenCalledWith('Carte créée', expect.stringContaining('Glorbo'));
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
