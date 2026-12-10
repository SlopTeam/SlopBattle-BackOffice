import { ChangeDetectionStrategy, Component, computed, input, model } from '@angular/core';
import { Icon } from '../icon/icon';

/**
 * Numéros de page à afficher : les trois premiers, les trois derniers et ceux autour de la page
 * courante ; null marque un saut (« … »). Ex. : page 1 sur 10 → 1 2 3 … 8 9 10.
 */
export function pageItems(page: number, pageCount: number): (number | null)[] {
  const shown = [1, 2, 3, page - 1, page, page + 1, pageCount - 2, pageCount - 1, pageCount]
    .filter((p, i, all) => p >= 1 && p <= pageCount && all.indexOf(p) === i)
    .sort((a, b) => a - b);

  const items: (number | null)[] = [];
  let previous = 0;
  for (const p of shown) {
    // Un seul numéro manquant prend la même place que « … » : autant l'afficher.
    if (p - previous === 2) items.push(p - 1);
    else if (p - previous > 2) items.push(null);
    items.push(p);
    previous = p;
  }
  return items;
}

/**
 * Pagination « ← 1 2 3 … 8 9 10 → », liée à la page du parent : <app-pager [(page)]="page" />.
 * Les flèches restent focusables en bout de course (aria-disabled) : le focus ne tombe pas sur la
 * page quand on atteint la première ou la dernière.
 */
@Component({
  selector: 'app-pager',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav class="pager" [attr.aria-label]="label()">
      <button
        type="button"
        class="pager__btn"
        aria-label="Page précédente"
        [attr.aria-disabled]="page() <= 1"
        (click)="go(page() - 1)"
      >
        <app-icon name="arrowLeft" [size]="16" />
      </button>
      <!-- suivi par numéro : le bouton cliqué reste le même élément, et garde le focus -->
      @for (item of items(); track item ?? 'gap-' + $index) {
        @if (item === null) {
          <span class="pager__gap" aria-hidden="true">…</span>
        } @else {
          <button
            type="button"
            class="pager__btn"
            [attr.aria-label]="'Page ' + item"
            [attr.aria-current]="item === page() ? 'page' : null"
            (click)="go(item)"
          >
            {{ item }}
          </button>
        }
      }
      <button
        type="button"
        class="pager__btn"
        aria-label="Page suivante"
        [attr.aria-disabled]="page() >= pageCount()"
        (click)="go(page() + 1)"
      >
        <app-icon name="arrowRight" [size]="16" />
      </button>
      <span class="visually-hidden" aria-live="polite"
        >Page {{ page() }} sur {{ pageCount() }}</span
      >
    </nav>
  `,
  styles: `
    .pager {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: center;
      gap: 4px;
    }
    .pager__btn {
      display: grid;
      place-items: center;
      min-width: 36px;
      height: 36px;
      padding: 0 8px;
      border: 1px solid transparent;
      border-radius: var(--radius-sm);
      background: transparent;
      color: var(--color-gray-700);
      font: inherit;
      font-size: 14px;
      font-variant-numeric: tabular-nums;
      cursor: pointer;
      transition:
        background-color 0.15s,
        color 0.15s;

      &:hover:not([aria-disabled='true']) {
        background: var(--color-gray-100);
        color: var(--color-gray-900);
      }
      &[aria-current='page'] {
        border-color: var(--color-brand-strong);
        background: var(--color-brand-soft);
        color: var(--color-brand-stronger);
        font-weight: 600;
      }
      &[aria-disabled='true'] {
        color: var(--color-gray-300);
        cursor: not-allowed;
      }
    }
    .pager__gap {
      min-width: 24px;
      color: var(--color-gray-400);
      text-align: center;
    }
  `,
})
export class Pager {
  readonly page = model.required<number>();
  readonly pageCount = input.required<number>();
  /** Nom de la navigation pour les lecteurs d'écran (ex. : « Pages d'images »). */
  readonly label = input.required<string>();

  protected readonly items = computed(() => pageItems(this.page(), this.pageCount()));

  protected go(page: number): void {
    if (page >= 1 && page <= this.pageCount()) this.page.set(page);
  }
}
