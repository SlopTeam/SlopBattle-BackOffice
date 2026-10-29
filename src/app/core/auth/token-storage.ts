import { Injectable } from '@angular/core';

const KEY = 'slopbattle.bo.token';

/** JWT de l'admin connecté, gardé dans le localStorage (durée de vie : 1 h côté API). */
@Injectable({ providedIn: 'root' })
export class TokenStorage {
  get(): string | null {
    const token = this.read();
    if (token && isExpired(token)) {
      this.clear();
      return null;
    }
    return token;
  }

  set(token: string): void {
    try {
      localStorage.setItem(KEY, token);
    } catch {
      // Stockage indisponible (navigation privée stricte) : la session ne survivra pas au rechargement.
    }
  }

  clear(): void {
    try {
      localStorage.removeItem(KEY);
    } catch {
      // idem
    }
  }

  private read(): string | null {
    try {
      return localStorage.getItem(KEY);
    } catch {
      return null;
    }
  }
}

function isExpired(token: string): boolean {
  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return typeof payload.exp === 'number' && payload.exp * 1000 <= Date.now();
  } catch {
    return true;
  }
}
