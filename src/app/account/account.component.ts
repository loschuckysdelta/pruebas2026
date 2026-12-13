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

  protected async updateTheme(event: Event): Promise<void> {
    const select = event.target as HTMLSelectElement;
    await this.perform(() => this.accounts.setTheme(select.value as Account['theme']), 'Preferencia guardada.');
    select.value = this.account()?.theme ?? 'dark';
  }

  protected removePhone(): Promise<void> {
    return this.perform(() => this.accounts.removePhone(), 'Teléfono eliminado.');
  }

  protected logout(): Promise<void> {
    return this.perform(() => this.accounts.logout());
  }

  protected deleteAccount(dialog: HTMLDialogElement): Promise<void> {
    dialog.close();
    return this.perform(() => this.accounts.deleteAccount());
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
