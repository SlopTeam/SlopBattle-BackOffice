import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Apollo } from 'apollo-angular';
import { debounceTime, firstValueFrom, map } from 'rxjs';
import {
  BoostersListDocument,
  RemoveBoosterDocument,
  type BoosterItemFragment,
} from '../../core/graphql/generated/graphql';
import { NotificationService } from '../../core/notifications/notification.service';
import { ConfirmDialog } from '../../shared/dialog/confirm-dialog';
import { Icon } from '../../shared/icon/icon';
import { BoosterFormDialog } from './booster-form-dialog';
import { BoosterRaritiesDialog } from './booster-rarities-dialog';

/** Minuscules sans accents, pour une recherche tolérante. */
function normalize(value: string): string {
  return value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}

@Component({
  selector: 'app-boosters-page',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    DatePipe,
    Icon,
    BoosterFormDialog,
    BoosterRaritiesDialog,
    ConfirmDialog,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './boosters.html',
  styleUrl: './boosters.scss',
})
export class BoostersPage {
  private readonly apollo = inject(Apollo);
  private readonly notifications = inject(NotificationService);

  private readonly boostersQuery = this.apollo.watchQuery({ query: BoostersListDocument });
  private readonly boostersResult = toSignal(this.boostersQuery.valueChanges);

  private readonly boosters = computed(() => {
    const result = this.boostersResult();
    return result?.dataState === 'complete' ? result.data.boosters : undefined;
  });
  protected readonly loading = computed(() => !this.boosters() && !this.boostersResult()?.error);
  protected readonly failed = computed(() => !this.boosters() && !!this.boostersResult()?.error);
  protected readonly total = computed(() => this.boosters()?.length ?? 0);

  protected readonly search = new FormControl('', { nonNullable: true });
  private readonly searchTerm = toSignal(
    this.search.valueChanges.pipe(debounceTime(150), map(normalize)),
    { initialValue: '' },
  );

  protected readonly filtered = computed(() => {
    const term = this.searchTerm();
    return (this.boosters() ?? [])
      .filter((booster) => !term || normalize(`${booster.name} ${booster.type}`).includes(term))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  });

  /** undefined = formulaire fermé, null = création, booster = édition. */
  protected readonly editing = signal<BoosterItemFragment | null | undefined>(undefined);
  protected readonly raritiesOf = signal<BoosterItemFragment | undefined>(undefined);
  protected readonly deleting = signal<BoosterItemFragment | undefined>(undefined);
  protected readonly removing = signal(false);

  /** Boosters dont l'image ne se charge pas : on affiche un emplacement vide à la place. */
  protected readonly brokenImages = signal<ReadonlySet<string>>(new Set());

  protected markBroken(id: string): void {
    this.brokenImages.update((ids) => new Set(ids).add(id));
  }

  protected resetSearch(): void {
    this.search.setValue('');
  }

  protected refreshList(): void {
    void this.boostersQuery.refetch();
  }

  protected retry(): void {
    void this.boostersQuery.refetch();
  }

  protected async confirmRemove(): Promise<void> {
    const booster = this.deleting();
    if (!booster || this.removing()) return;

    this.removing.set(true);
    try {
      await firstValueFrom(
        this.apollo.mutate({
          mutation: RemoveBoosterDocument,
          variables: { id: booster.id },
          update: (cache) => {
            cache.evict({ id: cache.identify({ __typename: 'BoosterEntity', id: booster.id }) });
            cache.gc();
          },
          refetchQueries: ['BoostersList'],
        }),
      );
      this.notifications.success('Booster supprimé', `« ${booster.name} » a été supprimé.`);
      this.deleting.set(undefined);
    } catch {
      // Déjà notifié par le client Apollo.
    } finally {
      this.removing.set(false);
    }
  }
}
