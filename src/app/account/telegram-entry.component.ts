import { Component, DestroyRef, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AccountService, TelegramChallenge } from './account.service';

type Scope = 'profile' | 'phone';
type AuthResult = { id_token?: string; error?: string };
type LoginSdk = {
  auth(options: { client_id: number; scope: Scope[]; lang: string; nonce: string }, callback: (result: AuthResult) => void): void;
  close(): void;
};
const sdk = () => (window as Window & { Telegram?: { Login?: LoginSdk } }).Telegram?.Login;

let sdkLoad: Promise<LoginSdk> | undefined;
function loadSdk(): Promise<LoginSdk> {
  const installed = sdk();
  if (installed) return Promise.resolve(installed);
  sdkLoad ??= new Promise<LoginSdk>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://oauth.telegram.org/js/telegram-login.js?6';
    script.async = true;
    const timer = window.setTimeout(fail, 12_000);
    function fail(): void {
      window.clearTimeout(timer);
      script.remove();
      sdkLoad = undefined;
      reject(new Error('No se pudo cargar Telegram. Inténtalo de nuevo.'));
    }
    script.onerror = fail;
    script.onload = () => {
      const login = sdk();
      if (!login) return fail();
      window.clearTimeout(timer);
      resolve(login);
    };
    document.head.append(script);
  });
  return sdkLoad;
}

@Component({
  selector: 'app-telegram-entry',
  imports: [RouterLink],
  template: `
    @if (accounts.account(); as account) {
      <div class="telegram-entry">
        <a class="account-button" routerLink="/cuenta">Mi cuenta</a>
        @if (account.botStartUrl; as botStartUrl) {
          <a class="account-button bot-link" [href]="botStartUrl" target="_blank" rel="noopener noreferrer">Abrir bot</a>
          <p>Pulsa «Iniciar» en Telegram para registrarte en el bot.</p>
        }
        <a class="privacy-link" routerLink="/privacidad">Privacidad y derechos de cuenta</a>
      </div>
    }
    <div class="demo-form">
      <ng-content />
      @if (!accounts.account()) {
        <button type="button" class="form-unlock" aria-label="Desbloquear formulario de demostración"
          aria-haspopup="dialog" (click)="open(dialog)"></button>
      }
    </div>

    <dialog #dialog aria-labelledby="telegram-title" (cancel)="cancelDialog($event)">
      <img src="/logo.png" alt="Los Chuckys" width="86" />
      <h2 id="telegram-title">Inicia sesión para continuar</h2>
      <button type="button" class="account-button" autofocus [disabled]="busy()" (click)="start(dialog)">
        Iniciar sesión con Telegram
      </button>
      <label>
        <input type="checkbox" [checked]="sharePhone" [disabled]="busy()" (change)="changePhone($event)" />
        Solicitar a Telegram que comparta mi teléfono (opcional)
      </label>
      @if (status()) { <p role="status">{{ status() }}</p> }
      <button type="button" class="close-dialog" (click)="dismiss(dialog)">Cerrar</button>
    </dialog>
  `,
  styles: `
    :host { display: block; }
    .telegram-entry { text-align: center; margin: 0 0 1rem; }
    .bot-link { margin-inline-start: .5rem; }
    .privacy-link { display: block; width: fit-content; margin: .5rem auto 0; text-decoration: underline; }
    .demo-form { position: relative; }
    .form-unlock {
      position: absolute; inset: 0; width: 100%; padding: 0; border: 0;
      border-radius: 1.15rem; background: transparent;
    }
    .form-unlock:focus-visible { outline: 2px solid #f086a0; outline-offset: 2px; }
    dialog {
      max-width: min(24rem, 100% - 2rem); padding: 1.25rem; text-align: center;
      border: 1px solid var(--border-medium); border-radius: 1rem;
      background: var(--bg-surface); color: var(--text-primary);
    }
    dialog::backdrop { background: rgb(0 0 0 / .6); }
    h2 { margin: .5rem 0 1rem; font-size: 1.3rem; }
    label { display: flex; align-items: start; gap: .35rem; margin: .85rem 0; font-size: .85rem; color: var(--text-muted); }
    input { margin-block-start: .15rem; }
    p { font-size: .85rem; margin: .65rem 0; }
    .close-dialog { padding: .45rem .75rem; border: 0; background: transparent; color: inherit; text-decoration: underline; }
  `,
})
export class TelegramEntryComponent {
  protected readonly accounts = inject(AccountService);
  private readonly destroy = inject(DestroyRef);
  protected readonly status = signal('');
  protected readonly busy = signal(false);
  private readonly sessionCheck = this.accounts.refresh().catch(() => null);
  private activePopup?: LoginSdk;
  private signingIn = false;
  protected sharePhone = false;
  private prepared?: { challenge: TelegramChallenge; expiresAt: number; login: LoginSdk };
  private attempt = 0;
  private popupTimer?: number;

  constructor() {
    this.destroy.onDestroy(() => this.closePopup());
  }

  protected async open(dialog: HTMLDialogElement): Promise<void> {
    if (dialog.open) return;
    dialog.showModal();
    if (this.busy()) return;
    this.busy.set(true);
    const account = await this.sessionCheck;
    if (this.destroy.destroyed) return;
    if (account) {
      dialog.close();
      this.busy.set(false);
      return;
    }
    if (this.prepared && Date.now() < this.prepared.expiresAt) {
      this.busy.set(false);
    } else {
      await this.prepareForRetry();
    }
    if (dialog.open) dialog.querySelector<HTMLButtonElement>('.account-button')?.focus();
  }

  protected dismiss(dialog: HTMLDialogElement): void {
    if (this.signingIn) return;
    this.closePopup();
    dialog.close();
  }

  protected cancelDialog(event: Event): void {
    event.preventDefault();
    this.dismiss(event.target as HTMLDialogElement);
  }

  private closePopup(): void {
    window.clearTimeout(this.popupTimer);
    if (!this.activePopup) return;
    this.attempt++;
    this.activePopup.close();
    this.activePopup = undefined;
    this.busy.set(false);
  }

  private async prepare(): Promise<void> {
    const [challenge, login] = await Promise.all([this.accounts.challenge(this.sharePhone), loadSdk()]);
    this.prepared = { challenge, login, expiresAt: Date.now() + challenge.expiresIn - 10_000 };
  }

  protected changePhone(event: Event): void {
    this.sharePhone = (event.target as HTMLInputElement).checked;
    this.prepared = undefined;
    void this.prepareForRetry();
  }

  private async prepareForRetry(message = ''): Promise<void> {
    this.status.set(message);
    this.busy.set(true);
    try {
      await this.prepare();
    } catch (error) {
      this.showError(error);
    } finally {
      this.busy.set(false);
    }
  }

  protected start(dialog: HTMLDialogElement): void {
    const prepared = this.prepared;
    if (!prepared || Date.now() >= prepared.expiresAt) {
      void this.prepareForRetry('Cuando el botón esté disponible, vuelve a pulsarlo para abrir Telegram.');
      return;
    }
    this.prepared = undefined;
    this.busy.set(true);
    this.activePopup = prepared.login;
    this.status.set('Esperando la autorización en Telegram…');
    const attempt = ++this.attempt;
    this.popupTimer = window.setTimeout(() => {
      if (attempt !== this.attempt) return;
      this.closePopup();
      void this.prepareForRetry('Si Telegram no se abrió, permite las ventanas emergentes y vuelve a intentarlo.');
    }, 120_000);

    const finish = async (result: AuthResult): Promise<void> => {
      if (attempt !== this.attempt || this.destroy.destroyed) return;
      this.attempt++;
      window.clearTimeout(this.popupTimer);
      this.activePopup = undefined;
      try {
        if (!result.id_token) {
          const message = result.error !== 'popup_closed'
            ? 'Telegram no completó el acceso. Revisa que el dominio esté autorizado en BotFather.'
            : this.sharePhone
              ? 'Acceso cancelado. Puedes desmarcar la solicitud del teléfono y volver a intentarlo.'
              : 'Acceso cancelado. Vuelve a intentarlo cuando quieras.';
          await this.prepareForRetry(message);
          return;
        }
        this.signingIn = true;
        await this.accounts.login(result.id_token);
        if (!this.destroy.destroyed) {
          dialog.close();
          requestAnimationFrame(() => document.getElementById('voucher-select')?.focus());
        }
      } catch (error) {
        await this.prepareForRetry(error instanceof Error ? error.message : 'No se pudo iniciar sesión.');
      } finally {
        this.signingIn = false;
        this.busy.set(false);
      }
    };

    try {
      prepared.login.auth({
        client_id: prepared.challenge.clientId,
        scope: this.sharePhone ? ['profile', 'phone'] : ['profile'],
        nonce: prepared.challenge.nonce,
        lang: 'es',
      }, result => { void finish(result); });
    } catch {
      void finish({ error: 'telegram' });
    }
  }

  private showError(error: unknown): void {
    this.status.set(error instanceof Error ? error.message : 'No se pudo preparar el acceso a Telegram.');
  }
}
