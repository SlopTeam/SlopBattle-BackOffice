import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  input,
  linkedSignal,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import {
  AddRarityToBoosterDocument,
  BoosterRaritiesDocument,
  RemoveRarityFromBoosterDocument,
  UpdateBoosterRarityDocument,
  type BoosterItemFragment,
} from '../../core/graphql/generated/graphql';
import { NotificationService } from '../../core/notifications/notification.service';
import { toRarityOptions } from '../../core/rarity';
import { Icon } from '../../shared/icon/icon';
import { MAX_DROP_RATE, MIN_DROP_RATE, fromApiRate, isValidRate, toApiRate } from './drop-rate';

/** Pour une rareté liée, le pourcentage est obligatoire (contrairement aux cartes). */
function isRequiredRate(rate: number | null): boolean {
  return rate !== null && isValidRate(rate);
}

/** Raretés d'un booster et leur drop rate en pourcentage, dans un <dialog> natif. */
@Component({
  selector: 'app-booster-rarities-dialog',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './booster-rarities-dialog.html',
  styleUrl: './booster-rarities-dialog.scss',
})
export class BoosterRaritiesDialog {
  private readonly apollo = inject(Apollo);
  private readonly notifications = inject(NotificationService);

  readonly booster = input.required<BoosterItemFragment>();

  readonly saved = output();
  readonly closed = output();

  protected readonly minRate = MIN_DROP_RATE;
  protected readonly maxRate = MAX_DROP_RATE;

  private readonly query = this.apollo.watchQuery({
    query: BoosterRaritiesDocument,
    variables: { id: '' },
    fetchPolicy: 'network-only',
  });
  private readonly result = toSignal(this.query.valueChanges);

  private readonly data = computed(() => {
    const result = this.result();
    return result?.dataState === 'complete' ? result.data : undefined;
  });
  protected readonly loading = computed(() => !this.data() && !this.result()?.error);
  protected readonly failed = computed(() => !this.data() && !!this.result()?.error);

  protected readonly options = computed(() => toRarityOptions(this.data()?.rarities));

  private readonly links = computed(
    () =>
      new Map(
        (this.data()?.booster.rarities ?? []).map((link) => [
          link.rarity.id,
          { linkId: link.id, dropRate: fromApiRate(link.dropRate) },
        ]),
      ),
  );

  /** Sélection en cours d'édition (id de rareté → drop rate saisi). */
  protected readonly selection = linkedSignal<ReadonlyMap<string, number | null>>(
    () => new Map([...this.links()].map(([id, link]) => [id, link.dropRate])),
  );

  protected readonly saving = signal(false);

  private readonly changes = computed(() => {
    const links = this.links();
    const selection = this.selection();
    const add: { rarityId: string; dropRate: number | null }[] = [];
    const update: { linkId: string; dropRate: number | null }[] = [];
    const remove: string[] = [];
    for (const [id, rate] of selection) {
      if (!isRequiredRate(rate)) continue;
      const link = links.get(id);
      if (!link) add.push({ rarityId: id, dropRate: rate });
      else if (link.dropRate !== rate) update.push({ linkId: link.linkId, dropRate: rate });
    }
    for (const [id, link] of links) {
      if (!selection.has(id)) remove.push(link.linkId);
    }
    return { add, update, remove };
  });
  protected readonly changeCount = computed(() => {
    const { add, update, remove } = this.changes();
    return add.length + update.length + remove.length;
  });
  protected readonly hasInvalidRate = computed(() =>
    [...this.selection().values()].some((rate) => !isRequiredRate(rate)),
  );

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    afterNextRender(() => {
      void this.query.setVariables({ id: this.booster().id });
      this.dialog().nativeElement.showModal();
    });
  }

  protected isSelected(id: string): boolean {
    return this.selection().has(id);
  }

  protected rateOf(id: string): number | null {
    return this.selection().get(id) ?? null;
  }

  protected isInvalid(id: string): boolean {
    return this.isSelected(id) && !isRequiredRate(this.rateOf(id));
  }

  protected toggle(id: string): void {
    this.selection.update((current) => {
      const next = new Map(current);
      if (next.has(id)) next.delete(id);
      else next.set(id, this.links().get(id)?.dropRate ?? null);
      return next;
    });
  }

  protected setRate(id: string, event: Event): void {
    const raw = (event.target as HTMLInputElement).value;
    this.selection.update((current) => new Map(current).set(id, raw === '' ? null : Number(raw)));
  }

  protected retry(): void {
    void this.query.refetch();
  }

  protected close(): void {
    if (!this.saving()) this.closed.emit();
  }

  /** Échap ferme comme le bouton Annuler, sauf pendant l'enregistrement. */
  protected onCancel(event: Event): void {
    event.preventDefault();
    this.close();
  }

  protected async save(): Promise<void> {
    if (this.saving() || this.hasInvalidRate()) return;
    if (!this.changeCount()) {
      this.close();
      return;
    }

    const { add, update, remove } = this.changes();
    const boosterId = Number(this.booster().id);
    this.saving.set(true);
    try {
      const results = await Promise.allSettled([
        ...add.map(({ rarityId, dropRate }) =>
          firstValueFrom(
            this.apollo.mutate({
              mutation: AddRarityToBoosterDocument,
              variables: {
                input: { boosterId, rarityId: Number(rarityId), dropRate: toApiRate(dropRate) },
              },
            }),
          ),
        ),
        ...update.map(({ linkId, dropRate }) =>
          firstValueFrom(
            this.apollo.mutate({
              mutation: UpdateBoosterRarityDocument,
              variables: { id: linkId, input: { dropRate: toApiRate(dropRate) } },
            }),
          ),
        ),
        ...remove.map((linkId) =>
          firstValueFrom(
            this.apollo.mutate({
              mutation: RemoveRarityFromBoosterDocument,
              variables: { id: linkId },
            }),
          ),
        ),
      ]);

      // Les erreurs sont déjà notifiées par le client Apollo.
      if (results.some((r) => r.status === 'rejected')) {
        await this.query.refetch();
        return;
      }
      this.notifications.success(
        'Booster mis à jour',
        `Raretés de « ${this.booster().name} » enregistrées.`,
      );
      this.saved.emit();
    } finally {
      this.saving.set(false);
    }
  }
}
