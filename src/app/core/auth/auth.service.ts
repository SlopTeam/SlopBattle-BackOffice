import { computed, inject, Injectable, signal } from '@angular/core';
import { CombinedGraphQLErrors } from '@apollo/client/errors';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AdminMeDocument,
  LoginDocument,
  MeDocument,
  type UserRole,
} from '../graphql/generated/graphql';
import { TokenStorage } from './token-storage';

export interface AdminUser {
  id: number;
  email: string;
  role: UserRole | null;
}

export class LoginError extends Error {
  constructor(
    readonly reason: 'credentials' | 'not-admin' | 'network',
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
        this.apollo.mutate({ mutation: LoginDocument, variables: { input: { email, password } } }),
      );
      token = result.data!.login.access_token;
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
    if (environment.requireAdminRole && user.role !== 'ADMIN') {
      this.logout();
      throw new LoginError('not-admin', "Ce compte n'a pas les droits administrateur.");
    }
    return user;
  }

  /** Recharge la session depuis le jeton stocké. Appelé par le guard au premier accès. */
  async restore(): Promise<boolean> {
    if (this.currentUser()) return true;
    if (!this.tokens.get()) return false;
    const user = await this.fetchUser();
    if (!user || (environment.requireAdminRole && user.role !== 'ADMIN')) {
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
      const user = environment.requireAdminRole ? await this.queryAdminMe() : await this.queryMe();
      this.currentUser.set(user);
      return user;
    } catch {
      return null;
    }
  }

  private async queryMe(): Promise<AdminUser | null> {
    const { data } = await firstValueFrom(
      this.apollo.query({ query: MeDocument, fetchPolicy: 'network-only' }),
    );
    return data ? { id: data.me.id, email: data.me.email, role: null } : null;
  }

  private async queryAdminMe(): Promise<AdminUser | null> {
    const { data } = await firstValueFrom(
      this.apollo.query({ query: AdminMeDocument, fetchPolicy: 'network-only' }),
    );
    return data ? { ...data.me } : null;
  }
}
