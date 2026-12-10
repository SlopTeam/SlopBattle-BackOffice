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
  async function upload(byte: number): Promise<string> {
    const result = await firstValueFrom(
      TestBed.inject(Apollo).mutate({
        mutation: UploadMediaDocument,
        variables: { input: { data: btoa(String.fromCharCode(byte)), mimeType: 'image/png' } },
      }),
    );
    return result.data!.uploadMedia.url;
  }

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
});
