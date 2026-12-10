import { ComponentFixture, TestBed } from '@angular/core/testing';
import { InMemoryCache } from '@apollo/client';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { provideApollo } from 'apollo-angular';
import { MOCK_CARDS } from '../../core/graphql/mock/fixtures';
import { createMockLink } from '../../core/graphql/mock/mock.link';
import { NotificationService } from '../../core/notifications/notification.service';
import { BoosterCardsPage, fromApiRate, toApiRate } from './booster-cards';

describe('drop rate conversion', () => {
  it('converts a percentage to the integer stored by the API and back', () => {
    expect(toApiRate(0.1)).toBe(1);
    expect(toApiRate(50)).toBe(500);
    expect(toApiRate(100)).toBe(1000);
    expect(fromApiRate(1)).toBe(0.1);
    expect(fromApiRate(1000)).toBe(100);
  });

  it('maps an unset drop rate (null) to 0 and back', () => {
    expect(toApiRate(null)).toBe(0);
    expect(fromApiRate(0)).toBeNull();
  });
});

describe('BoosterCardsPage (API mockée)', () => {
  let fixture: ComponentFixture<BoosterCardsPage>;
  let host: HTMLElement;

  const tiles = () => [...host.querySelectorAll<HTMLElement>('.tile')];
  const tile = (title: string) => tiles().find((t) => t.textContent?.includes(title))!;
  const selected = () => tiles().filter((t) => t.classList.contains('tile--selected'));
  const rateInput = (title: string) =>
    tile(title).querySelector<HTMLInputElement>('.tile__rate input')!;
  const pick = (title: string) => tile(title).querySelector<HTMLButtonElement>('.tile__pick')!;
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

  function typeRate(title: string, value: string): void {
    const input = rateInput(title);
    input.value = value;
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  }

  const press = (title: string) => {
    pick(title).dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, button: 0 }));
    fixture.detectChanges();
  };
  const hover = (title: string, buttons = 1) => {
    tile(title).dispatchEvent(new MouseEvent('pointerenter', { buttons }));
    fixture.detectChanges();
  };
  const release = () => {
    document.dispatchEvent(new MouseEvent('pointerup', { bubbles: true }));
    fixture.detectChanges();
  };

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideApollo(() => ({ link: createMockLink(), cache: new InMemoryCache() })),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ id: '1' }) } },
        },
      ],
    });
    fixture = TestBed.createComponent(BoosterCardsPage);
    host = fixture.nativeElement;
    await settle(() => tiles().length > 0);
  });

  it('shows every card and marks the ones already in the booster', () => {
    expect(tiles().length).toBe(MOCK_CARDS.length);
    expect(selected().length).toBe(2);
    expect(rateInput('Tralalero Tralala').value).toBe('50');
    expect(rateInput('Tralalero Tralala').disabled).toBe(false);
    expect(rateInput('Frigo Camelo').disabled).toBe(true);
    expect(tile('Tralalero Tralala').querySelector('.tile__badge--check app-icon')).not.toBeNull();
  });

  it('shows a star only on selected cards that have a drop rate', () => {
    const star = (title: string) => tile(title).querySelector('.tile__badge--star');
    expect(star('Tralalero Tralala')).not.toBeNull();
    expect(star('Frigo Camelo')).toBeNull();

    pick('Frigo Camelo').click();
    fixture.detectChanges();
    expect(star('Frigo Camelo')).toBeNull();

    typeRate('Frigo Camelo', '20');
    expect(star('Frigo Camelo')).not.toBeNull();

    typeRate('Frigo Camelo', '');
    expect(star('Frigo Camelo')).toBeNull();
  });

  it('shows only the title and rarity under each card, without description or tags', () => {
    expect(host.textContent).not.toContain('star incontestée');
    expect(host.querySelector('.tile__meta')).toBeNull();
    expect(host.querySelector('.tile__title')).not.toBeNull();
  });

  it('filters through the GraphQL cards(filter) query and keeps the selection', async () => {
    pick('Frigo Camelo').click();
    fixture.detectChanges();
    expect(selected().length).toBe(3);

    const search = host.querySelector<HTMLInputElement>('#booster-cards-search')!;
    search.value = 'camelo';
    search.dispatchEvent(new Event('input'));
    await settle(() => tiles().length === 1);
    expect(tiles()[0].textContent).toContain('Frigo Camelo');

    search.value = 'introuvable';
    search.dispatchEvent(new Event('input'));
    await settle(
      () => tiles().length === 0 && host.textContent!.includes('Aucune carte ne correspond'),
    );

    search.value = '';
    search.dispatchEvent(new Event('input'));
    await settle(() => tiles().length === MOCK_CARDS.length);
    expect(selected().length).toBe(3);
  });

  it('selects cards by holding the click and hovering over them', () => {
    press('Bombardiro Crocodilo');
    hover('Brr Brr Patapim');
    hover('Frigo Camelo');
    release();
    expect(selected().length).toBe(5);

    // Une carte survolée sans bouton enfoncé n'est pas touchée.
    hover('Trippi Troppi', 0);
    expect(tile('Trippi Troppi').classList.contains('tile--selected')).toBe(false);
  });

  it('deselects while dragging when the drag starts on a selected card', () => {
    press('Tralalero Tralala');
    hover('Ballerina Cappuccina');
    release();
    expect(selected().length).toBe(0);
  });

  it('does not toggle twice on a mouse click, but toggles on a keyboard click', async () => {
    press('Frigo Camelo');
    release();
    pick('Frigo Camelo').click();
    expect(tile('Frigo Camelo').classList.contains('tile--selected')).toBe(true);

    await new Promise((resolve) => setTimeout(resolve));
    pick('Frigo Camelo').click();
    fixture.detectChanges();
    expect(tile('Frigo Camelo').classList.contains('tile--selected')).toBe(false);
  });

  it('selects the next N unselected cards in the displayed order', () => {
    const batch = host.querySelector<HTMLInputElement>('#booster-cards-batch')!;
    expect(batch.value).toBe('50');

    batch.value = '3';
    batch.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    buttonByText('Sélectionner les 3 suivantes').click();
    fixture.detectChanges();

    // Titres alphabétiques : Ballerina (déjà prise), puis Bombardiro, Bombombini, Brr Brr.
    expect(selected().length).toBe(5);
    expect(tile('Bombardiro Crocodilo').classList.contains('tile--selected')).toBe(true);
    expect(tile('Bombombini Gusini').classList.contains('tile--selected')).toBe(true);
    expect(tile('Brr Brr Patapim').classList.contains('tile--selected')).toBe(true);
    expect(tile('Chimpanzini Bananini').classList.contains('tile--selected')).toBe(false);
  });

  it('selects and deselects every displayed card', () => {
    buttonByText('Tout sélectionner').click();
    fixture.detectChanges();
    expect(selected().length).toBe(MOCK_CARDS.length);

    buttonByText('Tout désélectionner').click();
    fixture.detectChanges();
    expect(selected().length).toBe(0);
  });

  it('sorts the cards by title and by creation date, independently of the filters', () => {
    const sort = host.querySelector<HTMLSelectElement>('#booster-cards-sort')!;
    const sortBy = (key: string) => {
      sort.value = key;
      sort.dispatchEvent(new Event('change'));
      fixture.detectChanges();
    };

    expect(tiles()[0].textContent).toContain('Ballerina Cappuccina');

    sortBy('title-desc');
    expect(tiles()[0].textContent).toContain('Tung Tung Tung Sahur');
    expect(tiles()[tiles().length - 1].textContent).toContain('Ballerina Cappuccina');

    // createdAt des fixtures : la 1re carte est la plus ancienne, la dernière la plus récente.
    sortBy('oldest');
    expect(tiles()[0].textContent).toContain('Tralalero Tralala');
    expect(tiles()[tiles().length - 1].textContent).toContain('La Vaca Saturno Saturnita');

    sortBy('newest');
    expect(tiles()[0].textContent).toContain('La Vaca Saturno Saturnita');
    expect(tiles()[tiles().length - 1].textContent).toContain('Tralalero Tralala');
  });

  it('filters by rarity, category and type through the API, then resets', async () => {
    const choose = async (id: string, value: string, expected: number) => {
      const select = host.querySelector<HTMLSelectElement>(id)!;
      select.value = value;
      select.dispatchEvent(new Event('change'));
      await settle(() => tiles().length === expected);
    };

    // Rareté « Goated » (id 6) : une seule carte.
    await choose('#booster-cards-rarity', '6', 1);
    expect(tiles()[0].textContent).toContain('La Vaca Saturno Saturnita');

    // Rareté « Mid » (id 1) : Tralalero, Bombardiro, Tung Tung, Lirilì.
    await choose('#booster-cards-rarity', '1', 4);

    // + type « Attaque » (id 1) : Tralalero (0) et Lirilì (6).
    await choose('#booster-cards-type', '1', 2);

    // + catégorie « Meme FR » (id 2) : les cartes d'index multiple de 3 ont Brainrot + Meme FR.
    await choose('#booster-cards-category', '2', 2);

    buttonByText('Réinitialiser les filtres').click();
    await settle(() => tiles().length === MOCK_CARDS.length);
    expect(host.querySelector('#booster-cards-rarity')).toHaveProperty('value', '');
  });

  it('blocks saving on an out-of-range or too precise drop rate, but accepts an empty one', () => {
    typeRate('Tralalero Tralala', '200');
    expect(rateInput('Tralalero Tralala').getAttribute('aria-invalid')).toBe('true');
    expect(buttonByText('Enregistrer').disabled).toBe(true);

    typeRate('Tralalero Tralala', '0.05');
    expect(buttonByText('Enregistrer').disabled).toBe(true);

    typeRate('Tralalero Tralala', '');
    expect(rateInput('Tralalero Tralala').getAttribute('aria-invalid')).toBe('false');
    expect(buttonByText('Enregistrer').disabled).toBe(false);
  });

  it('hides and shows the card images', () => {
    expect(host.querySelectorAll('.tile img').length).toBe(MOCK_CARDS.length);

    buttonByText('Masquer les images').click();
    fixture.detectChanges();
    expect(host.querySelectorAll('.tile img').length).toBe(0);

    buttonByText('Afficher les images').click();
    fixture.detectChanges();
    expect(host.querySelectorAll('.tile img').length).toBe(MOCK_CARDS.length);
  });

  it('selects several cards with an unset drop rate, edits others and saves', async () => {
    const success = vi.spyOn(TestBed.inject(NotificationService), 'success');
    expect(buttonByText('Enregistrer').disabled).toBe(true);

    pick('Frigo Camelo').click();
    pick('Trippi Troppi').click();
    fixture.detectChanges();
    expect(selected().length).toBe(4);
    expect(rateInput('Trippi Troppi').value).toBe('');

    typeRate('Frigo Camelo', '1.2');
    typeRate('Tralalero Tralala', '70');
    expect(host.querySelector('.savebar__pending')?.textContent).toContain('3 modifications');

    buttonByText('Enregistrer').click();
    await settle(() => buttonByText('Enregistrer').disabled && !!success.mock.calls.length);
    expect(success).toHaveBeenCalledWith('Booster mis à jour', expect.stringContaining('4 cartes'));
    expect(selected().length).toBe(4);
    expect(rateInput('Frigo Camelo').value).toBe('1.2');
    expect(rateInput('Tralalero Tralala').value).toBe('70');
    expect(rateInput('Trippi Troppi').value).toBe('');
  });

  it('marks a selected card as banner and saves it', async () => {
    const success = vi.spyOn(TestBed.inject(NotificationService), 'success');
    const banner = (title: string) =>
      tile(title).querySelector<HTMLInputElement>('.tile__banner input')!;
    expect(banner('Frigo Camelo').disabled).toBe(true);

    const box = banner('Tralalero Tralala');
    expect(box.disabled).toBe(false);
    box.checked = true;
    box.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(host.querySelector('.savebar__pending')?.textContent).toContain('1 modification');

    buttonByText('Enregistrer').click();
    // Wait for the post-save refetch to finish, or the teardown aborts it.
    await settle(() => !!success.mock.calls.length && !host.querySelector('.savebar__pending'));
    expect(banner('Tralalero Tralala').checked).toBe(true);
  });

  it('removes a deselected card on save', async () => {
    pick('Tralalero Tralala').click();
    fixture.detectChanges();
    buttonByText('Enregistrer').click();
    await settle(() => selected().length === 1 && buttonByText('Enregistrer').disabled);
    expect(rateInput('Tralalero Tralala').disabled).toBe(true);
  });
});
