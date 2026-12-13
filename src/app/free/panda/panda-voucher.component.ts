import { VoucherImageExitComponent } from '../utils/components/voucher-image-exit.component';
import { Component, ViewEncapsulation, computed, inject, input } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { VoucherInput } from '../utils/data/voucher-data';

function formatFecha() {
  const meses = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

  const now = new Date();

  return `${now.getDate()} de ${meses[now.getMonth()]} ${now.getFullYear()}`;
}

function formatHora() {
  const now = new Date();

  const horas = now.getHours().toString().padStart(2, '0');
  const minutos = now.getMinutes().toString().padStart(2, '0');

  return `${horas}:${minutos}`;
}

function formatMonto(monto: number) {
  return Number(monto).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function escapeHtml(value: string) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function generarCCI() {
  // CCI peruano de 20 dígitos
  let cci = '';

  for (let i = 0; i < 20; i++) {
    cci += Math.floor(Math.random() * 10);
  }

  return cci;
}

function generarCodigo() {
  return crypto.randomUUID();
}

function buildHtml({ monto, nombre, destino, mensaje }: VoucherInput) {
  const cci = generarCCI();
  const codigo = generarCodigo();

  const mensajeLimpio = String(mensaje ?? '').trim();

  const mensajeRow = mensajeLimpio
    ? `
      <div class="row border">
         <span class="label">
            Mensajes
         </span>

         <span class="value">
            ${escapeHtml(mensajeLimpio)}
         </span>
      </div>
    `
    : '';
  return {
    MONTO: formatMonto(monto),
    DESTINATARIO: escapeHtml(nombre),
    ENTIDAD: escapeHtml(destino),
    CCI: cci,
    CODIGO: codigo,
    FECHA: formatFecha(),
    HORA: formatHora(),
    MENSAJES_ROW: mensajeRow,
  };
}

@Component({
  selector: 'app-panda-voucher',
  imports: [VoucherImageExitComponent],
  templateUrl: './panda-voucher.component.html',
  styleUrl: './panda-voucher.component.scss',
  encapsulation: ViewEncapsulation.None,
})
export class PandaVoucherComponent {
  readonly data = input.required<VoucherInput>();
  readonly ratio = input('430 / 932');
  private readonly sanitizer = inject(DomSanitizer);

  protected readonly fields = computed(() => {
    const data = this.data();
    const values = buildHtml(data);
    return {
      MONTO: this.sanitizer.bypassSecurityTrustHtml(String(values.MONTO)),
      DESTINATARIO: this.sanitizer.bypassSecurityTrustHtml(String(values.DESTINATARIO)),
      ENTIDAD: this.sanitizer.bypassSecurityTrustHtml(String(values.ENTIDAD)),
      CCI: this.sanitizer.bypassSecurityTrustHtml(String(values.CCI)),
      CODIGO: this.sanitizer.bypassSecurityTrustHtml(String(values.CODIGO)),
      FECHA: this.sanitizer.bypassSecurityTrustHtml(String(values.FECHA)),
      HORA: this.sanitizer.bypassSecurityTrustHtml(String(values.HORA)),
      MENSAJES_ROW: this.sanitizer.bypassSecurityTrustHtml(String(values.MENSAJES_ROW)),
    };
  });
}
