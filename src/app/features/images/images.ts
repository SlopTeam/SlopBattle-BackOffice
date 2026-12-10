import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import {
  DeleteMediaDocument,
  MediaListDocument,
  UploadMediaDocument,
  type MediaListQuery,
} from '../../core/graphql/generated/graphql';
import { IMAGE_TYPES, imageFileError, readAsBase64 } from '../../core/media';
import { NotificationService } from '../../core/notifications/notification.service';
import { ConfirmDialog } from '../../shared/dialog/confirm-dialog';
import { Icon } from '../../shared/icon/icon';

type MediaItem = MediaListQuery['medias'][number];

/** Toutes les images déposées : ajout et suppression (refusée par l'API si une carte l'utilise). */
@Component({
  selector: 'app-images-page',
  imports: [DatePipe, Icon, ConfirmDialog],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './images.html',
  styleUrl: './images.scss',
})
export class ImagesPage {
  private readonly apollo = inject(Apollo);
  private readonly notifications = inject(NotificationService);

  private readonly mediasQuery = this.apollo.watchQuery({ query: MediaListDocument });
  private readonly mediasResult = toSignal(this.mediasQuery.valueChanges);

  protected readonly medias = computed(() => {
    const result = this.mediasResult();
    return result?.dataState === 'complete' ? result.data.medias : undefined;
  });
  protected readonly loading = computed(() => !this.medias() && !this.mediasResult()?.error);
  protected readonly failed = computed(() => !this.medias() && !!this.mediasResult()?.error);
  protected readonly total = computed(() => this.medias()?.length ?? 0);

  protected readonly imageTypes = IMAGE_TYPES.join(',');
  protected readonly view = signal<'list' | 'grid'>('list');
  protected readonly uploading = signal(false);
  protected readonly deleting = signal<MediaItem | undefined>(undefined);
  protected readonly removing = signal(false);

  protected cardLabel(count: number): string {
    return count ? `${count} carte${count > 1 ? 's' : ''}` : 'Aucune carte';
  }

  protected deleteTitle(count: number): string {
    return count ? `Utilisée par ${this.cardLabel(count)} : suppression impossible` : 'Supprimer';
  }

  protected retry(): void {
    void this.mediasQuery.refetch();
  }

  protected async onFileSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = ''; // permet de renvoyer le même fichier
    if (!file) return;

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
          variables: { input: { data: await readAsBase64(file), mimeType: file.type } },
          refetchQueries: ['MediaList'],
        }),
      );
      this.notifications.success('Image ajoutée', `« ${file.name} » a été déposée.`);
    } catch {
      // Déjà notifié par le client Apollo.
    } finally {
      this.uploading.set(false);
    }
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
          refetchQueries: ['MediaList'],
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
