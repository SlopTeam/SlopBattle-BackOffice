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
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import {
  CreateBoosterDocument,
  UpdateBoosterDocument,
  type BoosterItemFragment,
  type CreateBoosterInput,
} from '../../core/graphql/generated/graphql';
import { NotificationService } from '../../core/notifications/notification.service';
import { Icon } from '../../shared/icon/icon';

export const NAME_MAX_LENGTH = 80;
const DEFAULT_DURATION_DAYS = 30;

/** ISO (UTC) → valeur d'un <input type="datetime-local"> en heure locale. */
function toLocalInput(iso: string): string {
  const date = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** La fin de disponibilité doit suivre le début. */
function dateRange(group: AbstractControl): ValidationErrors | null {
  const from = group.get('availableFrom')?.value as string;
  const until = group.get('availableUntil')?.value as string;
  return from && until && new Date(until) < new Date(from) ? { dateRange: true } : null;
}

/** Formulaire de création (booster = null) ou d'édition d'un booster, dans un <dialog> natif. */
@Component({
  selector: 'app-booster-form-dialog',
  imports: [ReactiveFormsModule, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './booster-form-dialog.html',
  styleUrl: './booster-form-dialog.scss',
})
export class BoosterFormDialog {
  private readonly apollo = inject(Apollo);
  private readonly notifications = inject(NotificationService);

  readonly booster = input<BoosterItemFragment | null>(null);

  readonly saved = output<BoosterItemFragment>();
  readonly closed = output();

  protected readonly nameMax = NAME_MAX_LENGTH;

  protected readonly form = new FormGroup(
    {
      name: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.maxLength(NAME_MAX_LENGTH)],
      }),
      type: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      price: new FormControl<number | null>(null, {
        validators: [Validators.required, Validators.min(0), Validators.pattern(/^\d+$/)],
      }),
      numberOfCards: new FormControl<number | null>(null, {
        validators: [Validators.required, Validators.min(1), Validators.pattern(/^\d+$/)],
      }),
      imageUrl: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.pattern(/^(https?:\/\/|data:image\/)\S+$/)],
      }),
      availableFrom: new FormControl(toLocalInput(new Date().toISOString()), {
        nonNullable: true,
        validators: [Validators.required],
      }),
      availableUntil: new FormControl(
        toLocalInput(new Date(Date.now() + DEFAULT_DURATION_DAYS * 86_400_000).toISOString()),
        { nonNullable: true, validators: [Validators.required] },
      ),
      isActive: new FormControl(true, { nonNullable: true }),
      /** Vide = pas de pity sur ce booster. */
      pityGoal: new FormControl<number | null>(null, {
        validators: [Validators.min(1), Validators.pattern(/^\d+$/)],
      }),
    },
    { validators: dateRange },
  );

  protected readonly isEdit = computed(() => this.booster() !== null);
  protected readonly saving = signal(false);
  protected readonly submitted = signal(false);

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    afterNextRender(() => {
      const booster = this.booster();
      if (booster) {
        this.form.setValue({
          name: booster.name,
          type: booster.type,
          price: booster.price,
          numberOfCards: booster.numberOfCards,
          imageUrl: booster.imageUrl,
          availableFrom: toLocalInput(booster.availableFrom),
          availableUntil: toLocalInput(booster.availableUntil),
          isActive: booster.isActive,
          pityGoal: booster.pityGoal ?? null,
        });
      }
      this.dialog().nativeElement.showModal();
    });
  }

  protected showError(name: keyof typeof this.form.controls): boolean {
    const control = this.form.controls[name];
    return control.invalid && (control.touched || this.submitted());
  }

  protected showRangeError(): boolean {
    return this.form.hasError('dateRange') && (this.submitted() || this.form.dirty);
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
    const input: CreateBoosterInput = {
      name: values.name.trim(),
      type: values.type.trim(),
      price: Number(values.price),
      numberOfCards: Number(values.numberOfCards),
      imageUrl: values.imageUrl.trim(),
      availableFrom: new Date(values.availableFrom).toISOString(),
      availableUntil: new Date(values.availableUntil).toISOString(),
      isActive: values.isActive,
      // null (et pas undefined) pour qu'une modification puisse retirer le pity
      pityGoal:
        values.pityGoal == null || String(values.pityGoal) === '' ? null : Number(values.pityGoal),
    };

    this.saving.set(true);
    try {
      const booster = this.booster();
      const saved = booster
        ? (
            await firstValueFrom(
              this.apollo.mutate({
                mutation: UpdateBoosterDocument,
                variables: { id: booster.id, input },
              }),
            )
          ).data?.updateBooster
        : (
            await firstValueFrom(
              this.apollo.mutate({
                mutation: CreateBoosterDocument,
                variables: { input },
                refetchQueries: ['BoostersList'],
              }),
            )
          ).data?.createBooster;
      if (!saved) return;

      this.notifications.success(
        booster ? 'Booster mis à jour' : 'Booster créé',
        `« ${saved.name} » est enregistré.`,
      );
      this.saved.emit(saved);
    } catch {
      // Déjà notifié par le client Apollo : on garde le formulaire ouvert pour corriger.
    } finally {
      this.saving.set(false);
    }
  }
}
