import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  input,
  output,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Apollo } from 'apollo-angular';
import { MediaGalleryDocument, type MediaGalleryQuery } from '../../core/graphql/generated/graphql';
import { Icon } from '../icon/icon';

export type MediaPickerItem = MediaGalleryQuery['medias'][number];

/**
 * Galerie des images déjà déposées, dans un <dialog> natif ouvert dès son affichage.
 * Le parent la monte avec un @if et la retire sur (picked) / (closed) ; le <dialog> est déjà
 * fermé à ce moment-là, le parent peut donc rendre le focus tout de suite.
 */
@Component({
  selector: 'app-media-picker-dialog',
  imports: [DatePipe, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './media-picker-dialog.html',
  styleUrl: './media-picker-dialog.scss',
})
export class MediaPickerDialog {
  private readonly apollo = inject(Apollo);

  /** URL de l'image actuelle : mise en évidence dans la grille. */
  readonly selectedUrl = input<string | null>(null);

  readonly picked = output<MediaPickerItem>();
  readonly closed = output();

  // Affiche tout de suite la dernière liste connue, puis la met à jour (images ajoutées ailleurs).
  private readonly mediasQuery = this.apollo.watchQuery({
    query: MediaGalleryDocument,
    fetchPolicy: 'cache-and-network',
  });
  private readonly mediasResult = toSignal(this.mediasQuery.valueChanges);

  protected readonly medias = computed(() => {
    const result = this.mediasResult();
    return result?.dataState === 'complete' ? result.data.medias : undefined;
  });
  protected readonly failed = computed(() => !this.medias() && !!this.mediasResult()?.error);

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    afterNextRender(() => this.dialog().nativeElement.showModal());
  }

  protected retry(): void {
    void this.mediasQuery.refetch();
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
