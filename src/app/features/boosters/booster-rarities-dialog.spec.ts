import { ComponentFixture, TestBed } from '@angular/core/testing';
import { InMemoryCache } from '@apollo/client';
import { provideApollo } from 'apollo-angular';
import { MOCK_BOOSTERS } from '../../core/graphql/mock/fixtures';
import { createMockLink } from '../../core/graphql/mock/mock.link';
import { NotificationService } from '../../core/notifications/notification.service';
import { BoosterRaritiesDialog } from './booster-rarities-dialog';

describe('BoosterRaritiesDialog (API mockée)', () => {
  let fixture: ComponentFixture<BoosterRaritiesDialog>;
  let host: HTMLElement;

  const rows = () => [...host.querySelectorAll<HTMLElement>('.row')];
  const row = (name: string) => rows().find((r) => r.textContent?.includes(name))!;
  const checkbox = (name: string) => row(name).querySelector<HTMLInputElement>('[type=checkbox]')!;
  const rate = (name: string) => row(name).querySelector<HTMLInputElement>('.row__rate input')!;
  const save = () =>
    [...host.querySelectorAll('button')].find((b) => b.textContent?.includes('Enregistrer'))!;

  async function settle(predicate: () => boolean): Promise<void> {
    await vi.waitFor(
      () => {
        fixture.detectChanges();
        if (!predicate()) throw new Error('pas encore');
      },
      { timeout: 3000, interval: 50 },
    );
  }

  function typeRate(name: string, value: string): void {
    rate(name).value = value;
    rate(name).dispatchEvent(new Event('input'));
    fixture.detectChanges();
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
    fixture = TestBed.createComponent(BoosterRaritiesDialog);
    fixture.componentRef.setInput('booster', { ...MOCK_BOOSTERS[0], cards: [], rarities: [] });
    host = fixture.nativeElement;
    await settle(() => rows().length > 0);
  });

  it('checks the rarities already linked, with their percentage', () => {
    expect(checkbox('Mid').checked).toBe(true);
    expect(rate('Mid').value).toBe('0.7');
    expect(checkbox('Chad').checked).toBe(true);
    expect(rate('Chad').value).toBe('0.3');
    expect(checkbox('Based').checked).toBe(false);
    expect(rate('Based').disabled).toBe(true);
  });

  it('requires a valid percentage for every checked rarity', () => {
    typeRate('Mid', '2');
    expect(rate('Mid').getAttribute('aria-invalid')).toBe('true');
    expect(save().disabled).toBe(true);

    typeRate('Mid', '');
    expect(rate('Mid').getAttribute('aria-invalid')).toBe('true');
    expect(save().disabled).toBe(true);

    typeRate('Mid', '0.5');
    expect(save().disabled).toBe(false);

    // Cocher une rareté sans pourcentage bloque aussi l'enregistrement.
    checkbox('Based').click();
    fixture.detectChanges();
    expect(save().disabled).toBe(true);
  });

  it('adds, updates and removes links then saves', async () => {
    const success = vi.spyOn(TestBed.inject(NotificationService), 'success');
    const saved = vi.fn();
    fixture.componentInstance.saved.subscribe(saved);

    checkbox('Based').click();
    fixture.detectChanges();
    typeRate('Based', '0.05');
    typeRate('Mid', '0.6');
    checkbox('Chad').click();
    fixture.detectChanges();

    save().click();
    await settle(() => saved.mock.calls.length === 1);
    expect(success).toHaveBeenCalledWith('Booster mis à jour', expect.stringContaining('Raretés'));
  });
});
