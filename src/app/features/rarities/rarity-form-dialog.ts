import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import {
  CreateRarityDocument,
  UpdateRarityDocument,
  type CreateRarityInput,
  type RarityItemFragment,
} from '../../core/graphql/generated/graphql';
import { NotificationService } from '../../core/notifications/notification.service';
import { Icon } from '../../shared/icon/icon';

export const NAME_MAX_LENGTH = 50;

/** Formulaire de création (rarity = null) ou d'édition d'une rareté, dans un <dialog> natif. */
@Component({
  selector: 'app-rarity-form-dialog',
  imports: [ReactiveFormsModule, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './rarity-form-dialog.html',
  styleUrl: './rarity-form-dialog.scss',
})
export class RarityFormDialog {
  private readonly apollo = inject(Apollo);
  private readonly notifications = inject(NotificationService);

  readonly rarity = input<RarityItemFragment | null>(null);

  readonly saved = output<RarityItemFragment>();
  readonly closed = output();

  protected readonly nameMax = NAME_MAX_LENGTH;

  protected readonly form = new FormGroup({
    name: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(NAME_MAX_LENGTH)],
    }),
    sortOrder: new FormControl<number | null>(null, { validators: [Validators.min(0)] }),
  });

  protected readonly isEdit = computed(() => this.rarity() !== null);
  protected readonly saving = signal(false);
  protected readonly submitted = signal(false);

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    afterNextRender(() => {
      const rarity = this.rarity();
      if (rarity) {
        this.form.setValue({ name: rarity.name, sortOrder: rarity.sortOrder ?? null });
      }
      this.dialog().nativeElement.showModal();
    });
  }

  protected showError(name: keyof typeof this.form.controls): boolean {
    const control = this.form.controls[name];
    return control.invalid && (control.touched || this.submitted());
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
    const input: CreateRarityInput = {
      name: values.name.trim(),
      sortOrder: values.sortOrder ?? undefined,
    };

    this.saving.set(true);
    try {
      const rarity = this.rarity();
      const saved = rarity
        ? (
            await firstValueFrom(
              this.apollo.mutate({
                mutation: UpdateRarityDocument,
                variables: { id: rarity.id, input },
              }),
            )
          ).data?.updateRarity
        : (
            await firstValueFrom(
              this.apollo.mutate({
                mutation: CreateRarityDocument,
                variables: { input },
                refetchQueries: ['RaritiesList'],
              }),
            )
          ).data?.createRarity;
      if (!saved) return;

      this.notifications.success(
        rarity ? 'Rareté mise à jour' : 'Rareté créée',
        `« ${saved.name} » est enregistrée.`,
      );
      this.saved.emit(saved);
    } catch {
      // Déjà notifié par le client Apollo : on garde le formulaire ouvert pour corriger.
    } finally {
      this.saving.set(false);
    }
  }
}
