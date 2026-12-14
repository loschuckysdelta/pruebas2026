import { DOCUMENT } from '@angular/common';
import { Injectable, inject, signal } from '@angular/core';
import { Router, CanActivateFn } from '@angular/router';

export interface Account {
  internalId: string;
  telegramId: string;
  name: string | null;
  firstName: string | null;
  lastName: string | null;
  username: string | null;
  picture: string | null;
  phone: string | null;
  registeredAt: string;
  lastLoginAt: string;
  accesses: string[];
  theme: 'light' | 'dark';
  sessionExpiresAt: string;
  botStartUrl: string | null;
}

export interface TelegramChallenge {
  nonce: string;
  clientId: number;
  expiresIn: number;
}

class AccountError extends Error {
  constructor(readonly status: number, message: string) { super(message); }
}

@Injectable({ providedIn: 'root' })
export class AccountService {
  private readonly document = inject(DOCUMENT);
  private readonly current = signal<Account | null>(null);
  readonly account = this.current.asReadonly();

  private setAccount(account: Account | null): void {
    this.current.set(account);
    this.document.documentElement.classList.toggle('account-light', account?.theme === 'light');
  }

  private async request<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
    const url = path === 'telegram' ? '/api/users' : '/api/account/' + path;
    const response = await fetch(url, {
      method,
      cache: 'no-store',
      credentials: 'same-origin',
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(15_000),
    });
    const data = response.headers.get('Content-Type')?.includes('application/json') ? await response.json() : undefined;
    if (!response.ok) {
      if (response.status === 401 && path !== 'telegram') this.setAccount(null);
      throw new AccountError(response.status, data?.error ?? 'No se pudo completar la solicitud. Inténtalo de nuevo.');
    }
    return data as T;
  }

  async refresh(): Promise<Account | null> {
    try {
      const account = await this.request<Account>('me');
      this.setAccount(account);
      return account;
    } catch (error) {
      if (error instanceof AccountError && error.status === 401) return null;
      throw error;
    }
  }

  challenge(): Promise<TelegramChallenge> {
    return this.request('challenge', 'POST', { sharePhone: true });
  }

  async login(idToken: string): Promise<void> {
    this.setAccount(await this.request<Account>('telegram', 'POST', { idToken }));
  }

  async setTheme(theme: Account['theme']): Promise<void> {
    this.setAccount(await this.request<Account>('preferences', 'PATCH', { theme }));
  }

  async logout(): Promise<void> {
    await this.request('logout', 'POST', {});
    this.setAccount(null);
  }

  async requestPrivacy(kind: 'privacy' | 'correction', details: string): Promise<void> {
    await this.request('privacy-requests', 'POST', { kind, details });
  }

  async requestDeletion(): Promise<void> {
    await this.request('deletion-requests', 'POST', {});
  }
}

export const accountGuard: CanActivateFn = async () => {
  const accounts = inject(AccountService);
  const home = inject(Router).createUrlTree(['/']);
  try {
    return (await accounts.refresh()) ? true : home;
  } catch {
    return home;
  }
};
