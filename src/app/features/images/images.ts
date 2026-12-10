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
  IMAGE_TYPES,
  MEDIA_PAGE_SIZE,
  MEDIA_SEARCH_DEBOUNCE_MS,
  imageFileError,
  mediaLabel,
  sourceFileError,
  uploadInput,
} from '../../core/media';
import { NotificationService } from '../../core/notifications/notification.service';
import { ConfirmDialog } from '../../shared/dialog/confirm-dialog';
import { Icon } from '../../shared/icon/icon';
import { ImageCropDialog } from '../../shared/image-crop/image-crop-dialog';

type MediaPageResult = MediaPageQuery['mediasPage'];
type MediaItem = MediaPageResult['items'][number];

/**
 * Toutes les images déposées, page par page : recherche (nom ou carte), filtre « Non utilisées »,
 * tri par date, ajout et suppression (refusée par l'API si une carte l'utilise).
 */
@Component({
  selector: 'app-images-page',
  imports: [DatePipe, ReactiveFormsModule, Icon, ConfirmDialog, ImageCropDialog],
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
    pageSize: MEDIA_PAGE_SIZE,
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

  protected readonly imageTypes = IMAGE_TYPES.join(',');
  protected readonly view = signal<'list' | 'grid'>('list');
  protected readonly uploading = signal(false);
  /** Fichier en cours de cadrage : l'éditeur est ouvert tant qu'il y en a un. */
  protected readonly cropping = signal<File | undefined>(undefined);
  protected readonly deleting = signal<MediaItem | undefined>(undefined);
  protected readonly removing = signal(false);

  private readonly fileInput = viewChild.required<ElementRef<HTMLInputElement>>('fileInput');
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

  protected async confirmRemove(): Promise<void> {
    const media = this.deleting();
    if (!media || this.removing()) return;

    this.removing.set(true);
    try {
      await firstValueFrom(
        this.apollo.mutate({
          mutation: DeleteMediaDocument,
          variables: { id: media.id },
          update: (cache) => {
            cache.evict({ id: cache.identify({ __typename: 'Media', id: media.id }) });
            cache.gc();
          },
          refetchQueries: ['MediaPage'],
        }),
      );
      this.notifications.success('Image supprimée');
    } catch {
      // Déjà notifié par le client Apollo (ex. : une carte l'utilise depuis le chargement de la liste).
    } finally {
      this.removing.set(false);
      this.deleting.set(undefined);
    }
  }
}
