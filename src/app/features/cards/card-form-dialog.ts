import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import {
  CreateCardDocument,
  UpdateCardDocument,
  UploadMediaDocument,
  type CardFormOptionsQuery,
  type CardItemFragment,
  type CreateCardInput,
} from '../../core/graphql/generated/graphql';
import { IMAGE_TYPES, imageFileError, sourceFileError, uploadInput } from '../../core/media';
import { NotificationService } from '../../core/notifications/notification.service';
import { toRarityOptions } from '../../core/rarity';
import { Icon } from '../../shared/icon/icon';
import { ImageCropDialog } from '../../shared/image-crop/image-crop-dialog';
import {
  MediaPickerDialog,
  type MediaPickerItem,
} from '../../shared/media-picker/media-picker-dialog';

export const TITLE_MAX_LENGTH = 80;
export const DESCRIPTION_MAX_LENGTH = 500;

type Option = { id: string; name: string };
/** Image affichée : mediaId vaut null tant que la carte garde son image actuelle. */
type CardImage = { url: string; mediaId: string | null };

/** Formulaire de création (card = null) ou d'édition d'une carte, dans un <dialog> natif. */
@Component({
  selector: 'app-card-form-dialog',
  imports: [ReactiveFormsModule, Icon, ImageCropDialog, MediaPickerDialog],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './card-form-dialog.html',
  styleUrl: './card-form-dialog.scss',
})
export class CardFormDialog {
  private readonly apollo = inject(Apollo);
  private readonly notifications = inject(NotificationService);

  readonly card = input<CardItemFragment | null>(null);
  readonly options = input<CardFormOptionsQuery | undefined>();

  readonly saved = output<CardItemFragment>();
  readonly closed = output();

  protected readonly rarities = computed(() => toRarityOptions(this.options()?.rarities));
  protected readonly titleMax = TITLE_MAX_LENGTH;
  protected readonly descriptionMax = DESCRIPTION_MAX_LENGTH;
  protected readonly imageTypes = IMAGE_TYPES.join(',');

  protected readonly form = new FormGroup({
    title: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(TITLE_MAX_LENGTH)],
    }),
    description: new FormControl('', {
      nonNullable: true,
      validators: [Validators.maxLength(DESCRIPTION_MAX_LENGTH)],
    }),
    image: new FormControl<CardImage | null>(null, { validators: [Validators.required] }),
    rarityId: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    categoryIds: new FormControl<string[]>([], { nonNullable: true }),
    typeIds: new FormControl<string[]>([], { nonNullable: true }),
  });

  private readonly values = toSignal(this.form.valueChanges, {
    initialValue: this.form.getRawValue(),
  });

  protected readonly isEdit = computed(() => this.card() !== null);
  protected readonly saving = signal(false);
  protected readonly submitted = signal(false);
  protected readonly imageBroken = signal(false);
  protected readonly uploading = signal(false);
  protected readonly imageError = signal('');
  protected readonly pickerOpen = signal(false);
  /** Fichier en cours de cadrage : l'éditeur est ouvert tant qu'il y en a un. */
  protected readonly cropping = signal<File | undefined>(undefined);
  private readonly injector = inject(Injector);

  protected readonly preview = computed(() => {
    const values = this.values();
    return {
      title: values.title?.trim() || 'Sans titre',
      imageUrl: values.image?.url ?? '',
      rarity: this.rarities().find((rarity) => rarity.id === values.rarityId),
    };
  });
  protected readonly titleLength = computed(() => this.values().title?.length ?? 0);
  protected readonly descriptionLength = computed(() => this.values().description?.length ?? 0);

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly fileInput = viewChild.required<ElementRef<HTMLInputElement>>('fileInput');
  private readonly galleryButton =
    viewChild.required<ElementRef<HTMLButtonElement>>('galleryButton');

  constructor() {
    // Création : présélectionne la première rareté dès que la liste est chargée.
    effect(() => {
      const first = this.rarities()[0];
      const control = this.form.controls.rarityId;
      if (first && !control.value) control.setValue(first.id);
    });

    afterNextRender(() => {
      const card = this.card();
      if (card) {
        this.form.setValue({
          title: card.title,
          description: card.description ?? '',
          image: { url: card.imageUrl, mediaId: null },
          rarityId: card.rarity.id,
          categoryIds: card.categories.map((c) => c.id),
          typeIds: card.types.map((t) => t.id),
        });
      }
      this.dialog().nativeElement.showModal();
    });
  }

  protected showError(name: keyof typeof this.form.controls): boolean {
    const control = this.form.controls[name];
    return control.invalid && (control.touched || this.submitted());
  }

  protected isSelected(name: 'categoryIds' | 'typeIds', option: Option): boolean {
    return this.form.controls[name].value.includes(option.id);
  }

  protected toggle(name: 'categoryIds' | 'typeIds', option: Option): void {
    const control = this.form.controls[name];
    const ids = control.value;
    control.setValue(
      ids.includes(option.id) ? ids.filter((id) => id !== option.id) : [...ids, option.id],
    );
    control.markAsDirty();
  }

  /** Ouvre l'éditeur de cadrage sur le fichier choisi ; rien n'est envoyé avant « Valider ». */
  protected onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = ''; // l'éditeur garde le fichier ; le même peut être rechoisi après Annuler
    if (!file) return;

    this.imageError.set(sourceFileError(file));
    if (!this.imageError()) this.cropping.set(file);
  }

  /** L'éditeur a déjà fermé son <dialog> : le focus revient au champ qui l'a ouvert. */
  protected closeCrop(): void {
    this.cropping.set(undefined);
    this.fileInput().nativeElement.focus();
  }

  /** Envoie l'image cadrée ; la carte ne reçoit que son mediaId à l'enregistrement. */
  protected async onCropped(file: File): Promise<void> {
    this.closeCrop();
    this.imageError.set(imageFileError(file));
    if (this.imageError()) return;

    this.uploading.set(true);
    try {
      const result = await firstValueFrom(
        this.apollo.mutate({
          mutation: UploadMediaDocument,
          variables: { input: await uploadInput(file) },
        }),
      );
      const media = result.data?.uploadMedia;
      if (!media) return;
      this.imageBroken.set(false);
      this.form.controls.image.setValue({ url: media.url, mediaId: media.id });
      this.form.controls.image.markAsDirty();
    } catch {
      // Déjà notifié par le client Apollo : l'image actuelle reste en place.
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

  /** Réutilise une image déjà déposée, sans nouvel envoi. */
  protected pickFromGallery(media: MediaPickerItem): void {
    this.imageError.set('');
    this.imageBroken.set(false);
    this.form.controls.image.setValue({ url: media.url, mediaId: media.id });
    this.form.controls.image.markAsDirty();
    this.closePicker();
  }

  /** La galerie a déjà fermé son <dialog> : le focus peut revenir au bouton qui l'a ouverte. */
  protected closePicker(): void {
    this.pickerOpen.set(false);
    this.galleryButton().nativeElement.focus();
  }

  protected close(): void {
    if (!this.saving()) this.closed.emit();
  }

  /** Échap ferme comme le bouton Annuler, sauf pendant l'enregistrement. */
  protected onCancel(event: Event): void {
    event.preventDefault();
    this.close();
  }

  protected async submit(): Promise<void> {
    this.submitted.set(true);
    if (this.form.invalid || this.saving() || this.uploading()) {
      this.form.markAllAsTouched();
      return;
    }

    const values = this.form.getRawValue();
    const input: CreateCardInput = {
      title: values.title.trim(),
      description: values.description.trim() || null,
      // sans nouvelle image, la carte garde la sienne
      ...(values.image?.mediaId && { mediaId: Number(values.image.mediaId) }),
      rarityId: Number(values.rarityId),
      categoryIds: values.categoryIds.map(Number),
      typeIds: values.typeIds.map(Number),
    };

    this.saving.set(true);
    try {
      const card = this.card();
      const saved = card
        ? (
            await firstValueFrom(
              this.apollo.mutate({
                mutation: UpdateCardDocument,
                variables: { id: card.id, input },
              }),
            )
          ).data?.updateCard
        : (
            await firstValueFrom(
              this.apollo.mutate({
                mutation: CreateCardDocument,
                variables: { input },
                refetchQueries: ['CardsList'],
              }),
            )
          ).data?.createCard;
      if (!saved) return;

      this.notifications.success(
        card ? 'Carte mise à jour' : 'Carte créée',
        `« ${saved.title} » est enregistrée.`,
      );
      this.saved.emit(saved);
    } catch {
      // Déjà notifié par le client Apollo : on garde le formulaire ouvert pour corriger.
    } finally {
      this.saving.set(false);
    }
  }
}
