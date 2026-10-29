import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Icon, type IconName } from '../../shared/icon/icon';

@Component({
  selector: 'app-stat-tile',
  imports: [Icon, DecimalPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[attr.data-rarity]': 'accent()', '[attr.aria-busy]': 'loading()' },
  template: `
    <div class="head">
      <span class="label">{{ label() }}</span>
      <span class="icon"><app-icon [name]="icon()" [size]="18" /></span>
    </div>
    @if (loading()) {
      <span class="value value--loading" aria-label="Chargement"></span>
    } @else if (value() === null) {
      <span class="value value--empty">—</span>
    } @else {
      <span class="value">{{ value() | number }}</span>
    }
    <p class="hint">{{ value() === null && !loading() ? unavailableHint() : hint() }}</p>
  `,
  styles: `
    :host {
      position: relative;
      display: flex;
      flex-direction: column;
      gap: 8px;
      padding: 20px;
      overflow: hidden;
      border: 1px solid var(--color-gray-200);
      border-radius: var(--radius-card);
      background: var(--color-white);
      box-shadow: var(--shadow-sm);
    }
    /* Bordure supérieure à la couleur d'une rareté, comme le cadre des cartes */
    :host::before {
      content: '';
      position: absolute;
      inset: 0 0 auto;
      height: 4px;
      background: var(--rarity, var(--color-brand));
    }
    .head {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .label {
      color: var(--color-gray-600);
      font-size: 14px;
      font-weight: 500;
    }
    .icon {
      display: grid;
      place-items: center;
      width: 34px;
      height: 34px;
      border-radius: var(--radius-md);
      background: var(--rarity-bg, var(--color-gray-100));
      color: var(--rarity-text, var(--color-gray-700));
    }
    .value {
      font-size: 34px;
      font-weight: 700;
      letter-spacing: -0.02em;
      line-height: 1.1;
      font-variant-numeric: tabular-nums;
    }
    .value--empty {
      color: var(--color-gray-400);
    }
    .value--loading {
      width: 96px;
      height: 37px;
      border-radius: var(--radius-sm);
      background: var(--color-gray-100);
    }
    .hint {
      color: var(--color-gray-500);
      font-size: 13px;
    }
  `,
})
export class StatTile {
  readonly label = input.required<string>();
  readonly value = input.required<number | null>();
  readonly icon = input.required<IconName>();
  readonly hint = input('');
  readonly unavailableHint = input('Donnée indisponible');
  readonly loading = input(false);
  /** Code de rareté utilisé comme couleur d'accent */
  readonly accent = input<string>();
}
