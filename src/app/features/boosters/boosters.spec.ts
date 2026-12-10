import { ComponentFixture, TestBed } from '@angular/core/testing';
import { InMemoryCache } from '@apollo/client';
import { provideRouter } from '@angular/router';
import { provideApollo } from 'apollo-angular';
import { MOCK_BOOSTERS } from '../../core/graphql/mock/fixtures';
import { createMockLink } from '../../core/graphql/mock/mock.link';
import { NotificationService } from '../../core/notifications/notification.service';
import { BoostersPage } from './boosters';

describe('BoostersPage (API mockée)', () => {
  let fixture: ComponentFixture<BoostersPage>;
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

  const submit = () =>
    query<HTMLFormElement>('app-booster-form-dialog form').dispatchEvent(new Event('submit'));

  beforeAll(() => {
    // jsdom n'implémente pas les modales natives.
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
      this.open = true;
    };
  });

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideApollo(() => ({ link: createMockLink(), cache: new InMemoryCache() })),
      ],
    });
    fixture = TestBed.createComponent(BoostersPage);
    host = fixture.nativeElement;
    await settle(() => rows().length > 0);
  });

  it('lists every booster, newest first', () => {
    expect(rows().length).toBe(MOCK_BOOSTERS.length);
    expect(rows()[0].textContent).toContain('Booster Halloween 2025');
    expect(rows()[0].textContent).toContain('Inactif');
    expect(rows()[0].textContent).toContain('Cartes (0)');
    expect(host.textContent).toContain('Cartes (2)');
    expect(host.textContent).toContain('Raretés (2)');
  });

  it('filters by name or type, ignoring case and accents', async () => {
    type(query<HTMLInputElement>('#boosters-search'), 'legendaire');
    await settle(() => rows().length === 1);
    expect(rows()[0].textContent).toContain('Booster Légendaire');
  });

  it('creates a booster from the form', async () => {
    const before = rows().length;
    const success = vi.spyOn(TestBed.inject(NotificationService), 'success');
    buttonByText('Nouveau booster').click();
    await settle(() => !!host.querySelector('#booster-name'));

    // Formulaire vide : l'envoi est bloqué et les erreurs s'affichent.
    submit();
    fixture.detectChanges();
    expect(host.textContent).toContain('Le nom est obligatoire.');

    type(query<HTMLInputElement>('#booster-name'), 'Booster Test');
    type(query<HTMLInputElement>('#booster-type'), 'event');
    type(query<HTMLInputElement>('#booster-price'), '300');
    type(query<HTMLInputElement>('#booster-cards'), '6');
    type(query<HTMLInputElement>('#booster-image'), 'https://cdn.example.com/booster.png');
    type(query<HTMLInputElement>('#booster-pity'), '0');
    submit();
    fixture.detectChanges();
    expect(host.textContent).toContain("Un nombre entier d'au moins 1");

    type(query<HTMLInputElement>('#booster-pity'), '10');
    submit();

    await settle(() => !host.querySelector('app-booster-form-dialog'));
    await settle(() => rows().length === before + 1);
    expect(rows()[0].textContent).toContain('Booster Test');
    expect(success).toHaveBeenCalledWith('Booster créé', expect.stringContaining('Booster Test'));
  });

  it('rejects an availability end before its start', async () => {
    buttonByText('Nouveau booster').click();
    await settle(() => !!host.querySelector('#booster-name'));

    type(query<HTMLInputElement>('#booster-from'), '2026-12-10T10:00');
    type(query<HTMLInputElement>('#booster-until'), '2026-12-01T10:00');
    submit();
    fixture.detectChanges();
    expect(host.textContent).toContain('La fin doit suivre le début.');
  });

  it('removes a booster after confirmation', async () => {
    const before = rows().length;
    query<HTMLButtonElement>('button[aria-label="Supprimer Booster Halloween 2025"]').click();
    await settle(() => !!host.querySelector('app-confirm-dialog'));

    buttonByText('Supprimer').click();
    await settle(() => rows().length === before - 1);
    expect(host.textContent).not.toContain('Booster Halloween 2025');
    expect(host.querySelector('app-confirm-dialog')).toBeNull();
  });
});
