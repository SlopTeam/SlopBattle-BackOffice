import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import {
  RaritiesListDocument,
  RemoveRarityDocument,
  type RarityItemFragment,
} from '../../core/graphql/generated/graphql';
import { NotificationService } from '../../core/notifications/notification.service';
import { ConfirmDialog } from '../../shared/dialog/confirm-dialog';
import { Icon } from '../../shared/icon/icon';
import { RarityFormDialog } from './rarity-form-dialog';

@Component({
  selector: 'app-rarities-page',
  imports: [DatePipe, Icon, RarityFormDialog, ConfirmDialog],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './rarities.html',
  styleUrl: './rarities.scss',
})
export class RaritiesPage {
  private readonly apollo = inject(Apollo);
  private readonly notifications = inject(NotificationService);

  private readonly raritiesQuery = this.apollo.watchQuery({ query: RaritiesListDocument });
  private readonly raritiesResult = toSignal(this.raritiesQuery.valueChanges);

  protected readonly rarities = computed(() => {
    const result = this.raritiesResult();
    if (result?.dataState !== 'complete') return undefined;
    return [...result.data.rarities].sort(
      (a, b) =>
        (a.sortOrder ?? Number.MAX_SAFE_INTEGER) - (b.sortOrder ?? Number.MAX_SAFE_INTEGER) ||
        a.name.localeCompare(b.name),
    );
  });
  protected readonly loading = computed(() => !this.rarities() && !this.raritiesResult()?.error);
  protected readonly failed = computed(() => !this.rarities() && !!this.raritiesResult()?.error);
  protected readonly total = computed(() => this.rarities()?.length ?? 0);

  /** undefined = formulaire fermé, null = création, rareté = édition. */
  protected readonly editing = signal<RarityItemFragment | null | undefined>(undefined);
  protected readonly deleting = signal<RarityItemFragment | undefined>(undefined);
  protected readonly removing = signal(false);

  protected retry(): void {
    void this.raritiesQuery.refetch();
  }

  protected async confirmRemove(): Promise<void> {
    const rarity = this.deleting();
    if (!rarity || this.removing()) return;

    this.removing.set(true);
    try {
      await firstValueFrom(
        this.apollo.mutate({
          mutation: RemoveRarityDocument,
          variables: { id: rarity.id },
          update: (cache) => {
            cache.evict({ id: cache.identify({ __typename: 'RarityEntity', id: rarity.id }) });
            cache.gc();
          },
          refetchQueries: ['RaritiesList'],
        }),
      );
      this.notifications.success('Rareté supprimée', `« ${rarity.name} » a été supprimée.`);
      this.deleting.set(undefined);
    } catch {
      // Déjà notifié par le client Apollo.
    } finally {
      this.removing.set(false);
    }
  }
}
