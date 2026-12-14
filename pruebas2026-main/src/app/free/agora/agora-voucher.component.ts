import { Component, ViewEncapsulation, computed, inject, input } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { VoucherInput } from '../utils/data/voucher-data';
import { escapeVoucherText } from '../utils/helpers/voucher.utils';

const CHECK_IMG = '/free/agora/resources/check_agora.png';
const TICKET_IMG = '/free/agora/resources/ticket_agora.png';
function randomOperacion() {
  return `1${Math.floor(Math.random() * 1000000000000000)
    .toString()
    .padStart(15, '0')}`.slice(0, 16);
}

function formatFecha() {
  const now = new Date();
  return {
    fecha: `${now.getDate().toString().padStart(2, '0')}/${(now.getMonth() + 1).toString().padStart(2, '0')}/${now.getFullYear()}`,
    hora: `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`,
  };
}

function formatMonto(monto: number) {
  return Number(monto).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function buildHtml({ monto, nombre, digitos, mensaje, destino = 'AGORA/OH!' }: VoucherInput) {
  const { fecha, hora } = formatFecha();

  const esCompraIzi = nombre.toLowerCase().startsWith('izi*') || nombre.toLowerCase().startsWith('*izi');

  const tituloHtml = esCompraIzi ? `<div class="text-xs font-light mb-2">Compraste en</div>${nombre.toUpperCase()}` : 'Pago realizado';

  const iconHtml = esCompraIzi ? `<img src="${TICKET_IMG}" class="w-6rem h-6rem">` : `<img src="${CHECK_IMG}" class="w-5rem h-5rem">`;

  const titularHtml = esCompraIzi
    ? ''
    : `<div class="row flex justify-content-between">
        <span>Pagaste a</span>
        <span>${nombre.toUpperCase()}</span>
       </div>`;

  const digitosLimpios = String(digitos || '').trim();
  const celularDisplay = /^\d{3}$/.test(digitosLimpios) || /^\d{9}$/.test(digitosLimpios) ? digitosLimpios : '';

  const celularHtml =
    celularDisplay && !esCompraIzi
      ? `<div class="row flex justify-content-between">
        <span>Celular</span>
        <span class="flex align-items-center gap-1">
          ${/^\d{3}$/.test(digitosLimpios) ? '<div class="text-xs">•••</div><div class="text-xs">•••</div>' : ''}
          <div>${celularDisplay}</div>
        </span>
       </div>`
      : '';

  const destinoHtml = esCompraIzi
    ? `<div class="row flex justify-content-between">
        <span>Tipo de operación</span>
        <span>Pago a comercios</span>
       </div>`
    : `<div class="row flex justify-content-between">
        <span>Destino</span>
        <span>${destino.toUpperCase()}</span>
       </div>`;

  const mensajeHtml = mensaje
    ? `<div class="row flex justify-content-between">
        <span>Motivo</span>
        <span>${mensaje}</span>
       </div>`
    : '';
  return {
    MONTO: formatMonto(monto),
    TITULO: tituloHtml,
    TITULAR: titularHtml,
    CELULAR: celularHtml,
    MENSAJE: mensajeHtml,
    DESTINO: destinoHtml,
    FECHA: fecha,
    HORA: hora,
    OPERACION: randomOperacion(),
    ICON: iconHtml,
  };
}

@Component({
  selector: 'app-agora-voucher',
  templateUrl: './agora-voucher.component.html',
  styleUrl: './agora-voucher.component.scss',
  encapsulation: ViewEncapsulation.None,
})
export class AgoraVoucherComponent {
  readonly data = input.required<VoucherInput>();
  readonly ratio = input('430 / 932');
  private readonly sanitizer = inject(DomSanitizer);

  protected readonly fields = computed(() => {
    const data = this.data();
    const values = buildHtml({
      ...data,
      nombre: escapeVoucherText(data.nombre),
      mensaje: escapeVoucherText(data.mensaje),
      destino: escapeVoucherText(data.destino),
    });
    return {
      MONTO: this.sanitizer.bypassSecurityTrustHtml(String(values.MONTO)),
      TITULO: this.sanitizer.bypassSecurityTrustHtml(String(values.TITULO)),
      TITULAR: this.sanitizer.bypassSecurityTrustHtml(String(values.TITULAR)),
      CELULAR: this.sanitizer.bypassSecurityTrustHtml(String(values.CELULAR)),
      MENSAJE: this.sanitizer.bypassSecurityTrustHtml(String(values.MENSAJE)),
      DESTINO: this.sanitizer.bypassSecurityTrustHtml(String(values.DESTINO)),
      FECHA: this.sanitizer.bypassSecurityTrustHtml(String(values.FECHA)),
      HORA: this.sanitizer.bypassSecurityTrustHtml(String(values.HORA)),
      OPERACION: this.sanitizer.bypassSecurityTrustHtml(String(values.OPERACION)),
      ICON: this.sanitizer.bypassSecurityTrustHtml(String(values.ICON)),
    };
  });
}
