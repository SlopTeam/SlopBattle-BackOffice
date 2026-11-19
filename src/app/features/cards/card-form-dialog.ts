import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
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
  type CardFormOptionsQuery,
  type CardItemFragment,
  type CreateCardInput,
} from '../../core/graphql/generated/graphql';
import { NotificationService } from '../../core/notifications/notification.service';
import { toRarityOptions } from '../../core/rarity';
import { Icon } from '../../shared/icon/icon';

export const TITLE_MAX_LENGTH = 80;
export const DESCRIPTION_MAX_LENGTH = 500;

type Option = { id: string; name: string };

/** Formulaire de création (card = null) ou d'édition d'une carte, dans un <dialog> natif. */
@Component({
  selector: 'app-card-form-dialog',
  imports: [ReactiveFormsModule, Icon],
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

  protected readonly form = new FormGroup({
    title: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(TITLE_MAX_LENGTH)],
    }),
    description: new FormControl('', {
      nonNullable: true,
      validators: [Validators.maxLength(DESCRIPTION_MAX_LENGTH)],
    }),
    imageUrl: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/^(https?:\/\/|data:image\/)\S+$/)],
    }),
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

  protected readonly preview = computed(() => {
    const values = this.values();
    return {
      title: values.title?.trim() || 'Sans titre',
      imageUrl: this.form.controls.imageUrl.valid ? values.imageUrl : '',
      rarity: this.rarities().find((rarity) => rarity.id === values.rarityId),
    };
  });
  protected readonly titleLength = computed(() => this.values().title?.length ?? 0);
  protected readonly descriptionLength = computed(() => this.values().description?.length ?? 0);

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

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
          imageUrl: card.imageUrl,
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

  protected onImageUrlChange(): void {
    this.imageBroken.set(false);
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
    if (this.form.invalid || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }

    const values = this.form.getRawValue();
    const input: CreateCardInput = {
      title: values.title.trim(),
      description: values.description.trim() || null,
      imageUrl: values.imageUrl.trim(),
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
