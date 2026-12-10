import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  LOCALE_ID,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Apollo } from 'apollo-angular';
import { debounceTime, distinctUntilChanged, map } from 'rxjs';
import {
  MediaPickerDocument,
  type MediaPickerQuery,
  type MediaPickerQueryVariables,
  type MediaSort,
} from '../../core/graphql/generated/graphql';
import { MEDIA_PAGE_SIZE, MEDIA_SEARCH_DEBOUNCE_MS, mediaLabel } from '../../core/media';
import { Icon } from '../icon/icon';

type MediaPickerResult = MediaPickerQuery['mediasPage'];
export type MediaPickerItem = MediaPickerResult['items'][number];

/**
 * Galerie des images déjà déposées, dans un <dialog> natif ouvert dès son affichage :
 * recherche (nom ou carte), tri par date, et « Charger plus » pour les pages suivantes.
 * Le parent la monte avec un @if et la retire sur (picked) / (closed) ; le <dialog> est déjà
 * fermé à ce moment-là, le parent peut donc rendre le focus tout de suite.
 */
@Component({
  selector: 'app-media-picker-dialog',
  imports: [ReactiveFormsModule, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './media-picker-dialog.html',
  styleUrl: './media-picker-dialog.scss',
})
export class MediaPickerDialog {
  private readonly apollo = inject(Apollo);
  private readonly locale = inject(LOCALE_ID);

  /** URL de l'image actuelle : mise en évidence dans la grille. */
  readonly selectedUrl = input<string | null>(null);

  readonly picked = output<MediaPickerItem>();
  readonly closed = output();

  protected readonly search = new FormControl('', { nonNullable: true });
  protected readonly searchTerm = toSignal(
    this.search.valueChanges.pipe(
      debounceTime(MEDIA_SEARCH_DEBOUNCE_MS),
      map((value) => value.trim()),
      distinctUntilChanged(),
    ),
    { initialValue: '' },
  );
  protected readonly sort = new FormControl<MediaSort>('NEWEST', { nonNullable: true });
  private readonly sortValue = toSignal(this.sort.valueChanges, { initialValue: this.sort.value });

  /** Toujours la première page : « Charger plus » y ajoute les suivantes. */
  private readonly variables = computed<MediaPickerQueryVariables>(() => ({
    filter: { search: this.searchTerm() || null },
    page: 1,
    pageSize: MEDIA_PAGE_SIZE,
    sort: this.sortValue(),
  }));

  // Affiche tout de suite la dernière liste connue, puis la met à jour (images ajoutées ailleurs).
  private readonly mediasQuery = this.apollo.watchQuery({
    query: MediaPickerDocument,
    variables: this.variables(),
    fetchPolicy: 'cache-and-network',
  });
  private readonly mediasResult = toSignal(this.mediasQuery.valueChanges);

  /** Dernière liste reçue : elle reste affichée pendant une nouvelle recherche. */
  private readonly current = linkedSignal({
    source: this.mediasResult,
    computation: (
      result,
      previous?: { value: MediaPickerResult | undefined },
    ): MediaPickerResult | undefined => {
      if (result?.dataState === 'complete') return result.data.mediasPage;
      return result?.error ? undefined : previous?.value;
    },
  });

  protected readonly medias = computed(() => this.current()?.items);
  protected readonly failed = computed(() => !this.current() && !!this.mediasResult()?.error);
  protected readonly hasMore = computed(() => {
    const current = this.current();
    return !!current && current.page < current.pageCount;
  });
  protected readonly loadingMore = signal(false);

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    afterNextRender(() => this.dialog().nativeElement.showModal());
    effect(() => {
      // Erreur déjà notifiée par le client Apollo et affichée par la galerie.
      this.mediasQuery.setVariables(this.variables()).catch(() => undefined);
    });
  }

  protected label(media: MediaPickerItem): string {
    return mediaLabel(media, this.locale);
  }

  protected retry(): void {
    this.mediasQuery.refetch().catch(() => undefined);
  }

  /** Ajoute la page suivante à la liste, sans doublon si des images ont été ajoutées entre-temps. */
  protected async loadMore(): Promise<void> {
    const current = this.current();
    if (!current || this.loadingMore()) return;

    this.loadingMore.set(true);
    try {
      await this.mediasQuery.fetchMore({
        variables: { page: current.page + 1 },
        updateQuery: (previous, { fetchMoreResult }) => {
          const known = new Set(previous.mediasPage.items.map((media) => media.id));
          return {
            mediasPage: {
              ...fetchMoreResult.mediasPage,
              items: [
                ...previous.mediasPage.items,
                ...fetchMoreResult.mediasPage.items.filter((media) => !known.has(media.id)),
              ],
            },
          };
        },
      });
    } catch {
      // Déjà notifié par le client Apollo : la liste déjà chargée reste en place.
    } finally {
      this.loadingMore.set(false);
    }
  }

  protected pick(media: MediaPickerItem): void {
    this.dialog().nativeElement.close();
    this.picked.emit(media);
  }

  protected close(): void {
    this.dialog().nativeElement.close();
    this.closed.emit();
  }

  /** Échap ferme comme le bouton Fermer, sans toucher au <dialog> parent. */
  protected onCancel(event: Event): void {
    event.preventDefault();
    this.close();
  }
}
