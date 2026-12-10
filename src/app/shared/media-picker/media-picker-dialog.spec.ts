import { ComponentFixture, TestBed } from '@angular/core/testing';
import { InMemoryCache } from '@apollo/client';
import { Apollo, provideApollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { UploadMediaDocument } from '../../core/graphql/generated/graphql';
import { createMockLink } from '../../core/graphql/mock/mock.link';
import { MediaPickerDialog, type MediaPickerItem } from './media-picker-dialog';

describe('MediaPickerDialog (API mockée)', () => {
  let fixture: ComponentFixture<MediaPickerDialog>;
  let host: HTMLElement;
  let picked: MediaPickerItem[];
  let closed: number;

  const items = () => host.querySelectorAll<HTMLButtonElement>('.item');
  const dialog = () => host.querySelector('dialog')!;

  async function settle(predicate: () => boolean): Promise<void> {
    await vi.waitFor(
      () => {
        fixture.detectChanges();
        if (!predicate()) throw new Error('pas encore');
      },
      { timeout: 3000, interval: 50 },
    );
  }

  /** Dépose une image dans l'API mockée et renvoie son URL. */
  async function upload(byte: number, name?: string): Promise<string> {
    const result = await firstValueFrom(
      TestBed.inject(Apollo).mutate({
        mutation: UploadMediaDocument,
        variables: {
          input: { data: btoa(String.fromCharCode(byte)), mimeType: 'image/png', name },
        },
      }),
    );
    return result.data!.uploadMedia.url;
  }

  const labels = () => [...items()].map((b) => b.getAttribute('aria-label'));

  function open(selectedUrl: string | null = null): void {
    fixture = TestBed.createComponent(MediaPickerDialog);
    host = fixture.nativeElement;
    fixture.componentRef.setInput('selectedUrl', selectedUrl);
    fixture.componentInstance.picked.subscribe((media) => picked.push(media));
    fixture.componentInstance.closed.subscribe(() => closed++);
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

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideApollo(() => ({ link: createMockLink(), cache: new InMemoryCache() }))],
    });
    picked = [];
    closed = 0;
  });

  it('opens as a modal and lists the images, newest first, marking the current one', async () => {
    const first = await upload(1);
    const second = await upload(2);
    open(first);
    await settle(() => items().length === 2);

    expect(dialog().open).toBe(true);
    expect(items()[0].querySelector('img')!.getAttribute('src')).toBe(second);
    expect([...items()].map((b) => b.getAttribute('aria-pressed'))).toEqual(['false', 'true']);
  });

  it('emits the picked image after closing its dialog', async () => {
    const url = await upload(1);
    open();
    await settle(() => items().length === 1);

    items()[0].click();
    expect(dialog().open).toBe(false);
    expect(picked.map((m) => m.url)).toEqual([url]);
    expect(closed).toBe(0);
  });

  it('closes without picking, from the close button or Escape', async () => {
    open();
    await settle(() => host.textContent!.includes('Aucune image déposée'));

    host.querySelector<HTMLButtonElement>('button[aria-label="Fermer"]')!.click();
    expect(dialog().open).toBe(false);

    const escape = new Event('cancel', { cancelable: true });
    dialog().dispatchEvent(escape);
    expect(escape.defaultPrevented).toBe(true);
    expect(closed).toBe(2);
    expect(picked).toEqual([]);
  });

  it('names each image after its file, or its upload date when it has none', async () => {
    await upload(1);
    await upload(2, 'sahur.png');
    open();
    await settle(() => items().length === 2);

    expect(labels()[0]).toBe('Choisir « sahur.png »');
    expect(labels()[1]).toMatch(/^Choisir l'image du /);
  });

  it('searches while typing and sorts by date', async () => {
    await upload(1, 'tung.png');
    await upload(2, 'skibidi.png');
    open();
    await settle(() => items().length === 2);

    const search = host.querySelector<HTMLInputElement>('input[type="search"]')!;
    search.value = 'SKIBIDI';
    search.dispatchEvent(new Event('input'));
    await settle(() => items().length === 1);
    expect(labels()).toEqual(['Choisir « skibidi.png »']);

    search.value = 'patapim';
    search.dispatchEvent(new Event('input'));
    await settle(() => host.textContent!.includes('Aucune image ne correspond à « patapim ».'));

    search.value = '';
    search.dispatchEvent(new Event('input'));
    const sort = host.querySelector<HTMLSelectElement>('select')!;
    sort.value = 'OLDEST';
    sort.dispatchEvent(new Event('change'));
    await settle(() => labels().join() === 'Choisir « tung.png »,Choisir « skibidi.png »');
  });

  it('loads the next page under the first one', async () => {
    const apollo = TestBed.inject(Apollo);
    await Promise.all(
      Array.from({ length: 25 }, (_, i) =>
        firstValueFrom(
          apollo.mutate({
            mutation: UploadMediaDocument,
            variables: {
              input: {
                data: btoa(String.fromCharCode(i)),
                mimeType: 'image/png',
                name: `${i}.png`,
              },
            },
          }),
        ),
      ),
    );
    open();
    await settle(() => items().length === 24);

    const more = [...host.querySelectorAll('button')].find((b) =>
      b.textContent!.includes('Charger plus'),
    )!;
    more.click();
    await settle(() => items().length === 25);
    expect(labels().at(-1)).toBe('Choisir « 0.png »');
    expect(host.textContent).not.toContain('Charger plus');
  });
});
