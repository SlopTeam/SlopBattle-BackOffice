import { computed, inject, Injectable, signal } from '@angular/core';
import { CombinedGraphQLErrors } from '@apollo/client/errors';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { AdminLoginDocument, AdminMeDocument } from '../graphql/generated/graphql';
import { TokenStorage } from './token-storage';

export interface AdminUser {
  id: number;
  email: string;
}

export class LoginError extends Error {
  constructor(
    readonly reason: 'credentials' | 'network',
    message: string,
  ) {
    super(message);
  }
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly apollo = inject(Apollo);
  private readonly tokens = inject(TokenStorage);

  private readonly currentUser = signal<AdminUser | null>(null);
  readonly user = this.currentUser.asReadonly();
  readonly isAuthenticated = computed(() => this.currentUser() !== null);

  async login(email: string, password: string): Promise<AdminUser> {
    let token: string;
    try {
      const result = await firstValueFrom(
        this.apollo.mutate({
          mutation: AdminLoginDocument,
          variables: { input: { email, password } },
        }),
      );
      token = result.data!.adminLogin.access_token;
    } catch (error) {
      throw CombinedGraphQLErrors.is(error)
        ? new LoginError('credentials', 'E-mail ou mot de passe incorrect.')
        : new LoginError('network', "Impossible de joindre l'API. Elle est bien lancée ?");
    }

    this.tokens.set(token);
    const user = await this.fetchUser();
    if (!user) {
      this.logout();
      throw new LoginError('network', 'Connexion réussie mais le profil est introuvable.');
    }
    return user;
  }

  /** Recharge la session depuis le jeton stocké. Appelé par le guard au premier accès. */
  async restore(): Promise<boolean> {
    if (this.currentUser()) return true;
    if (!this.tokens.get()) return false;
    const user = await this.fetchUser();
    if (!user) {
      this.logout();
      return false;
    }
    return true;
  }

  logout(): void {
    this.tokens.clear();
    this.currentUser.set(null);
    void this.apollo.client.clearStore();
  }

  private async fetchUser(): Promise<AdminUser | null> {
    try {
      const { data } = await firstValueFrom(
        this.apollo.query({ query: AdminMeDocument, fetchPolicy: 'network-only' }),
      );
      const user = data ? { id: data.adminMe.id, email: data.adminMe.email } : null;
      this.currentUser.set(user);
      return user;
    } catch {
      return null;
    }
  }
}
