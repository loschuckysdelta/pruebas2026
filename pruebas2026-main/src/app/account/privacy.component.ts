import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AccountService } from './account.service';

@Component({
  selector: 'app-privacy',
  imports: [RouterLink],
  template: `
    <main>
      <a routerLink="/">Volver al inicio</a>
      <h1>Privacidad y derechos de cuenta</h1>
      @if (accounts.account()) {
        <p>Envía una solicitud para que el equipo de administración la revise.</p>
        <form (submit)="submit($event, kind.value, details.value)">
          <label for="request-kind">Tipo de solicitud</label>
          <select id="request-kind" #kind (change)="requestKind.set(kind.value)" [disabled]="busy()">
            <option value="privacy">Consulta de privacidad</option>
            <option value="correction">Rectificación de datos</option>
            <option value="closure">Cierre de cuenta</option>
          </select>
          <div [hidden]="requestKind() === 'closure'">
            <label for="request-details">Descripción</label>
            <textarea id="request-details" #details rows="4" maxlength="1000"
              [required]="requestKind() !== 'closure'" [disabled]="busy() || requestKind() === 'closure'"></textarea>
          </div>
          @if (requestKind() === 'closure') {
            <p>Tu cuenta seguirá activa mientras se revisa la solicitud.</p>
          }
          <button class="account-button" type="submit" [disabled]="busy()">Registrar solicitud</button>
        </form>
      } @else {
        <p>Vuelve al inicio e inicia sesión con Telegram para registrar una solicitud.</p>
      }
      <p role="status">{{ status() }}</p>
    </main>
  `,
  styles: `
    main { width: min(100% - 2rem, 36rem); margin: 2rem auto; }
    a { text-decoration: underline; }
    form, form div:not([hidden]) { display: grid; gap: .5rem; }
    form { gap: .75rem; }
    select, textarea {
      max-width: 100%;
      padding: .55rem;
      color: inherit;
      background: var(--bg-surface);
      border: 1px solid var(--border-medium);
      border-radius: .35rem;
      font: inherit;
    }
    textarea { resize: vertical; }
    button { justify-self: start; }
  `,
})
export class PrivacyComponent {
  protected readonly accounts = inject(AccountService);
  protected readonly busy = signal(false);
  protected readonly status = signal('');
  protected readonly requestKind = signal('privacy');

  protected async submit(event: SubmitEvent, kind: string, details: string): Promise<void> {
    event.preventDefault();
    if (this.busy()) return;
    this.busy.set(true);
    this.status.set('');
    try {
      if (kind === 'closure') {
        await this.accounts.requestDeletion();
      } else if (kind === 'privacy' || kind === 'correction') {
        await this.accounts.requestPrivacy(kind, details.trim());
      } else {
        return;
      }
      this.status.set('Solicitud registrada para su revisión.');
    } catch (error) {
      this.status.set(error instanceof Error ? error.message : 'No se pudo registrar la solicitud.');
    } finally {
      this.busy.set(false);
    }
  }
}
