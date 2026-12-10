import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  LOCALE_ID,
  afterNextRender,
  computed,
  effect,
  inject,
  linkedSignal,
  signal,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Apollo } from 'apollo-angular';
import { debounceTime, distinctUntilChanged, firstValueFrom, map } from 'rxjs';
import {
  DeleteMediaDocument,
  MediaPageDocument,
  UploadMediaDocument,
  type MediaPageQuery,
  type MediaPageQueryVariables,
  type MediaSort,
} from '../../core/graphql/generated/graphql';
import {
  IMAGES_PAGE_SIZE,
  IMAGE_TYPES,
  MEDIA_SEARCH_DEBOUNCE_MS,
  imageFileError,
  mediaLabel,
  sourceFileError,
  uploadInput,
} from '../../core/media';
import { isUnauthenticated } from '../../core/graphql/unauthenticated';
import { describeError } from '../../core/notifications/describe-error';
import { NotificationService } from '../../core/notifications/notification.service';
import { ConfirmDialog } from '../../shared/dialog/confirm-dialog';
import { Icon } from '../../shared/icon/icon';
import { ImageCropDialog } from '../../shared/image-crop/image-crop-dialog';
import { Pager } from '../../shared/pager/pager';

type MediaPageResult = MediaPageQuery['mediasPage'];
type MediaItem = MediaPageResult['items'][number];

/**
 * Toutes les images déposées, page par page : recherche (nom ou carte), filtre « Non utilisées »,
 * tri par date, ajout et suppression, une à une ou par sélection (refusée par l'API si une carte
 * l'utilise).
 */
@Component({
  selector: 'app-images-page',
  imports: [DatePipe, ReactiveFormsModule, Icon, ConfirmDialog, ImageCropDialog, Pager],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './images.html',
  styleUrl: './images.scss',
})
export class ImagesPage {
  private readonly apollo = inject(Apollo);
  private readonly notifications = inject(NotificationService);
  private readonly locale = inject(LOCALE_ID);

  protected readonly search = new FormControl('', { nonNullable: true });
  private readonly searchTerm = toSignal(
    this.search.valueChanges.pipe(
      debounceTime(MEDIA_SEARCH_DEBOUNCE_MS),
      map((value) => value.trim()),
      distinctUntilChanged(),
    ),
    { initialValue: '' },
  );
  protected readonly unusedOnly = signal(false);
  protected readonly sort = new FormControl<MediaSort>('NEWEST', { nonNullable: true });
  private readonly sortValue = toSignal(this.sort.valueChanges, { initialValue: this.sort.value });

  /** Revient à la première page dès que la recherche, le filtre ou le tri change. */
  protected readonly page = linkedSignal({
    source: () => [this.searchTerm(), this.unusedOnly(), this.sortValue()],
    computation: () => 1,
  });

  private readonly variables = computed<MediaPageQueryVariables>(() => ({
    filter: { search: this.searchTerm() || null, unused: this.unusedOnly() || null },
    page: this.page(),
    pageSize: IMAGES_PAGE_SIZE,
    sort: this.sortValue(),
  }));

  // Une seule requête suivie, dont seules les variables changent ; le cache sert la page tout de
  // suite, le réseau la met à jour (images ajoutées ou supprimées depuis).
  private readonly mediasQuery = this.apollo.watchQuery({
    query: MediaPageDocument,
    variables: this.variables(),
    fetchPolicy: 'cache-and-network',
  });
  private readonly mediasResult = toSignal(this.mediasQuery.valueChanges);

  /** Dernière page reçue : elle reste affichée pendant le chargement de la suivante. */
  private readonly current = linkedSignal({
    source: this.mediasResult,
    computation: (
      result,
      previous?: { value: MediaPageResult | undefined },
    ): MediaPageResult | undefined => {
      if (result?.dataState === 'complete') return result.data.mediasPage;
      return result?.error ? undefined : previous?.value;
    },
  });

  protected readonly medias = computed(() => this.current()?.items);
  protected readonly loading = computed(() => !this.current() && !this.mediasResult()?.error);
  protected readonly fetching = computed(() => !!this.mediasResult()?.loading);
  protected readonly failed = computed(() => !this.current() && !!this.mediasResult()?.error);
  protected readonly total = computed(() => this.current()?.total ?? 0);
  protected readonly pageCount = computed(() => this.current()?.pageCount ?? 1);
  protected readonly hasFilters = computed(() => this.searchTerm() !== '' || this.unusedOnly());

  /** Images cochées, sur la page affichée seulement : vidée au changement de page, de filtre ou de tri. */
  private readonly selectedIds = linkedSignal<MediaPageQueryVariables, ReadonlySet<string>>({
    source: this.variables,
    computation: () => new Set(),
  });
  /** Images supprimables de la page : aucune carte ne les utilise. */
  protected readonly deletable = computed(() => this.medias()?.filter((m) => !m.cardCount) ?? []);
  // Relue après coup, une image peut avoir quitté la page ou être devenue utilisée : on l'ignore.
  protected readonly selected = computed(() =>
    this.deletable().filter((m) => this.selectedIds().has(m.id)),
  );
  protected readonly allSelected = computed(
    () => this.selected().length > 0 && this.selected().length === this.deletable().length,
  );

  protected readonly imageTypes = IMAGE_TYPES.join(',');
  protected readonly view = signal<'list' | 'grid'>('list');
  protected readonly uploading = signal(false);
  /** Fichier en cours de cadrage : l'éditeur est ouvert tant qu'il y en a un. */
  protected readonly cropping = signal<File | undefined>(undefined);
  /** Images à supprimer, en attente de confirmation : une seule ou la sélection. */
  protected readonly deleting = signal<readonly MediaItem[]>([]);
  protected readonly removing = signal(false);
  /** Bouton qui a ouvert la confirmation : il retrouve le focus à la fermeture, s'il existe encore. */
  private opener: HTMLElement | null = null;

  private readonly fileInput = viewChild.required<ElementRef<HTMLInputElement>>('fileInput');
  private readonly panel = viewChild.required<ElementRef<HTMLElement>>('panel');
  private readonly injector = inject(Injector);

  constructor() {
    effect(() => {
      // Erreur déjà notifiée par le client Apollo et affichée par la page.
      this.mediasQuery.setVariables(this.variables()).catch(() => undefined);
    });
    // Après une suppression, la dernière page peut avoir disparu : on affiche celle d'avant.
    effect(() => {
      const pageCount = this.current()?.pageCount;
      if (pageCount && this.page() > pageCount) this.page.set(pageCount);
    });
  }

  protected label(media: MediaItem): string {
    return mediaLabel(media, this.locale);
  }

  protected cardLabel(count: number): string {
    return count ? `${count} carte${count > 1 ? 's' : ''}` : 'Aucune carte';
  }

  protected deleteTitle(count: number): string {
    return count ? `Utilisée par ${this.cardLabel(count)} : suppression impossible` : 'Supprimer';
  }

  /** La pagination est sous la liste : après un changement de page, on remonte au début de celle-ci. */
  protected showList(): void {
    const panel = this.panel().nativeElement;
    if (panel.getBoundingClientRect().top < 0) panel.scrollIntoView();
  }

  /** Même règle que selected() : une image devenue utilisée n'apparaît plus cochée. */
  protected isSelected(media: MediaItem): boolean {
    return !media.cardCount && this.selectedIds().has(media.id);
  }

  protected toggleSelected(media: MediaItem): void {
    this.selectedIds.update((ids) => {
      const next = new Set(ids);
      if (!next.delete(media.id)) next.add(media.id);
      return next;
    });
  }

  /** Coche toutes les images supprimables de la page, ou les décoche si elles le sont déjà. */
  protected toggleAll(): void {
    this.selectedIds.set(
      this.allSelected() ? new Set() : new Set(this.deletable().map((m) => m.id)),
    );
  }

  protected askDelete(medias: readonly MediaItem[]): void {
    this.opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    this.deleting.set(medias);
  }

  /** Ferme la confirmation ; après une suppression, son bouton a souvent disparu avec l'image. */
  protected closeConfirm(): void {
    this.deleting.set([]);
    const opener = this.opener;
    afterNextRender(
      () => {
        const selectAll = this.panel().nativeElement.querySelector<HTMLElement>('.bulk-bar input');
        (opener?.isConnected ? opener : (selectAll ?? this.fileInput().nativeElement)).focus();
      },
      { injector: this.injector },
    );
  }

  protected confirmHeading(count: number): string {
    return count > 1 ? `Supprimer ces ${count} images ?` : 'Supprimer cette image ?';
  }

  protected confirmMessage(medias: readonly MediaItem[]): string {
    const files =
      medias.length > 1
        ? `Les ${medias.length} fichiers seront supprimés.`
        : `Le fichier de ${this.label(medias[0])} sera supprimé.`;
    return `${files} Cette action est définitive.`;
  }

  protected toggleUnused(): void {
    this.unusedOnly.update((unused) => !unused);
  }

  protected resetFilters(): void {
    this.search.setValue('');
    this.unusedOnly.set(false);
  }

  protected retry(): void {
    this.mediasQuery.refetch().catch(() => undefined);
  }

  /** Ouvre l'éditeur de cadrage sur le fichier choisi ; rien n'est envoyé avant « Valider ». */
  protected onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = ''; // permet de rechoisir le même fichier
    if (!file) return;

    const error = sourceFileError(file);
    if (error) this.notifications.error('Image refusée', error);
    else this.cropping.set(file);
  }

  /** L'éditeur a déjà fermé son <dialog> : le focus revient au bouton « Ajouter une image ». */
  protected closeCrop(): void {
    this.cropping.set(undefined);
    this.fileInput().nativeElement.focus();
  }

  protected async onCropped(file: File): Promise<void> {
    this.closeCrop();
    const error = imageFileError(file);
    if (error) {
      this.notifications.error('Image refusée', error);
      return;
    }

    this.uploading.set(true);
    try {
      await firstValueFrom(
        this.apollo.mutate({
          mutation: UploadMediaDocument,
          variables: { input: await uploadInput(file) },
          refetchQueries: ['MediaPage'],
        }),
      );
      this.notifications.success('Image ajoutée', `« ${file.name} » a été déposée.`);
    } catch {
      // Déjà notifié par le client Apollo.
    } finally {
      this.uploading.set(false);
      this.refocusAfterUpload();
    }
  }

  /** Désactivé pendant l'envoi, le champ a perdu le focus : il le retrouve, sauf si l'admin est passé ailleurs. */
  private refocusAfterUpload(): void {
    afterNextRender(
      () => {
        if (document.activeElement === document.body) this.fileInput().nativeElement.focus();
      },
      { injector: this.injector },
    );
  }

  /**
   * Supprime les images confirmées, puis relit la page une seule fois. Chaque refus (une carte
   * l'utilise depuis le chargement de la liste) n'empêche pas les autres suppressions.
   */
  protected async confirmRemove(): Promise<void> {
    const medias = this.deleting();
    if (!medias.length || this.removing()) return;

    this.removing.set(true);
    // shortcut: une requête deleteMedia par image (16 au plus, la page affichée) ; une mutation
    // groupée côté API si la sélection doit un jour couvrir plusieurs pages.
    const results = await Promise.allSettled(medias.map((media) => this.deleteMedia(media.id)));
    await this.mediasQuery.refetch().catch(() => undefined);
    this.removing.set(false);
    this.closeConfirm();
    // Seules les images tentées quittent la sélection : une suppression à l'unité garde les autres.
    this.selectedIds.update((ids) => {
      const next = new Set(ids);
      for (const media of medias) next.delete(media.id);
      return next;
    });

    const deleted = results.filter((result) => result.status === 'fulfilled').length;
    if (deleted) {
      this.notifications.success(deleted > 1 ? `${deleted} images supprimées` : 'Image supprimée');
    }
    // Session expirée : le client Apollo renvoie déjà vers la page de connexion.
    const refusals = results.flatMap((result, i) =>
      result.status === 'rejected' && !isUnauthenticated(result.reason)
        ? [{ media: medias[i], ...describeError(result.reason, 'DeleteMedia') }]
        : [],
    );
    if (refusals.length === 1) {
      this.notifications.error('Image non supprimée', refusals[0].message, refusals[0].details);
    } else if (refusals.length) {
      this.notifications.error(
        `${refusals.length} images non supprimées`,
        refusals[0].message,
        refusals.map(({ media, message }) => `${this.label(media)} : ${message}`).join('\n'),
      );
    }
  }

  private deleteMedia(id: string) {
    return firstValueFrom(
      this.apollo.mutate({
        mutation: DeleteMediaDocument,
        variables: { id },
        // Les refus sont résumés en une seule notification par confirmRemove.
        context: { silent: true },
        update: (cache) => {
          cache.evict({ id: cache.identify({ __typename: 'Media', id }) });
          cache.gc();
        },
      }),
    );
  }
}
