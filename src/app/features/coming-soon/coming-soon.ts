import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon } from '../../shared/icon/icon';

@Component({
  selector: 'app-coming-soon-page',
  imports: [Icon, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="box">
      <span class="icon"><app-icon name="construction" [size]="28" /></span>
      <h1>{{ label() }}</h1>
      <p>Cette section du back-office arrive bientôt.</p>
      <a class="btn btn--secondary" routerLink="/">Retour au tableau de bord</a>
    </div>
  `,
  styles: `
    .box {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 12px;
      max-width: 420px;
      margin: 12vh auto 0;
      text-align: center;
    }
    .icon {
      display: grid;
      place-items: center;
      width: 64px;
      height: 64px;
      border-radius: var(--radius-card);
      background: var(--color-brand-soft);
      color: var(--color-brand-strong);
    }
    h1 {
      font-size: 24px;
    }
    p {
      color: var(--color-gray-600);
      margin-bottom: 8px;
    }
  `,
})
export class ComingSoonPage {
  /** Fourni par `data.label` de la route */
  readonly label = input('');
}
