import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService, LoginError } from '../../../core/auth/auth.service';
import { NotificationService } from '../../../core/notifications/notification.service';
import { environment } from '../../../../environments/environment';
import { Icon } from '../../../shared/icon/icon';

@Component({
  selector: 'app-login-page',
  imports: [ReactiveFormsModule, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './login.html',
  styleUrl: './login.scss',
})
export class LoginPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly notifications = inject(NotificationService);

  /** Query params (withComponentInputBinding) */
  readonly redirect = input<string>();
  readonly expired = input<string>();

  protected readonly form = inject(NonNullableFormBuilder).group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  protected readonly mockApi = environment.mockApi;
  protected readonly submitting = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly showPassword = signal(false);

  protected async submit(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.submitting.set(true);
    this.error.set(null);
    const { email, password } = this.form.getRawValue();
    try {
      const admin = await this.auth.login(email.trim(), password);
      this.notifications.success('Connexion réussie', `Bienvenue ${admin.email}.`);
      // N'accepte qu'un chemin interne, pour ne pas servir de redirection ouverte.
      const target =
        this.redirect()?.startsWith('/') && !this.redirect()?.startsWith('//')
          ? this.redirect()!
          : '/';
      await this.router.navigateByUrl(target);
    } catch (e) {
      this.error.set(e instanceof LoginError ? e.message : 'Une erreur inattendue est survenue.');
      this.form.controls.password.reset();
    } finally {
      this.submitting.set(false);
    }
  }
}
