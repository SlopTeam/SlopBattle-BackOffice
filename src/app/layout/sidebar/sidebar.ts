import { ChangeDetectionStrategy, Component, computed, inject, output } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { environment } from '../../../environments/environment';
import { Icon } from '../../shared/icon/icon';
import { NAV } from './nav';

@Component({
  selector: 'app-sidebar',
  imports: [RouterLink, RouterLinkActive, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.scss',
})
export class Sidebar {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  /** Émis au clic sur un lien, pour refermer le tiroir en mobile. */
  readonly navigate = output<void>();

  protected readonly nav = NAV;
  protected readonly mockApi = environment.mockApi;
  protected readonly email = computed(() => this.auth.user()?.email ?? '');
  protected readonly initial = computed(() => this.email().charAt(0).toUpperCase() || '?');

  protected logout(): void {
    this.auth.logout();
    void this.router.navigate(['/login']);
  }
}
