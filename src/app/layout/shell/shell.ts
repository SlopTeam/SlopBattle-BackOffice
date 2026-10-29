import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Icon } from '../../shared/icon/icon';
import { Sidebar } from '../sidebar/sidebar';

/** Cadre de l'espace admin : sidebar fixe en desktop, tiroir en mobile. */
@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, Sidebar, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'menuOpen.set(false)' },
  templateUrl: './shell.html',
  styleUrl: './shell.scss',
})
export class Shell {
  protected readonly menuOpen = signal(false);
}
