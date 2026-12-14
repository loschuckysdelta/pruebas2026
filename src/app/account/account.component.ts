import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Account, AccountService } from './account.service';

@Component({
  selector: 'app-account',
  imports: [DatePipe, RouterLink],
  templateUrl: './account.component.html',
  styleUrl: './account.component.scss',
})
export class AccountComponent {
  private readonly accounts = inject(AccountService);
  private readonly router = inject(Router);
  protected readonly account = this.accounts.account;
  protected readonly busy = signal(false);
  protected readonly status = signal('');
  protected readonly requestKind = signal('privacy');

  protected async updateTheme(event: Event): Promise<void> {
    const select = event.target as HTMLSelectElement;
    await this.perform(() => this.accounts.setTheme(select.value as Account['theme']), 'Preferencia guardada.');
    select.value = this.account()?.theme ?? 'dark';
  }

  protected logout(): Promise<void> {
    return this.perform(() => this.accounts.logout());
  }

  protected async submitRequest(event: SubmitEvent, kind: string, details: string): Promise<void> {
    event.preventDefault();
    if (this.busy()) return;
    if (kind === 'closure') {
      await this.perform(() => this.accounts.requestDeletion(), 'Solicitud registrada para su revisión.');
    } else if ((kind === 'privacy' || kind === 'correction') && details.trim()) {
      await this.perform(() => this.accounts.requestPrivacy(kind, details.trim()), 'Solicitud registrada para su revisión.');
    }
  }

  private async perform(action: () => Promise<void>, success = ''): Promise<void> {
    this.busy.set(true);
    this.status.set('');
    try {
      await action();
      this.status.set(success);
    } catch (error) {
      this.status.set(error instanceof Error ? error.message : 'No se pudo completar la solicitud.');
    } finally {
      this.busy.set(false);
      if (!this.account()) await this.router.navigate(['/']);
    }
  }
}
