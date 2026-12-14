import { Component, ViewEncapsulation, computed, inject, input } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { VoucherInput } from '../utils/data/voucher-data';
import { escapeVoucherText } from '../utils/helpers/voucher.utils';

const LOGO_CAJA = '/free/caja/resources/logo_caja.png';
const LOGO_PLIN = '/free/caja/resources/logo_plin.png';
function randomOperacion() {
  const now = new Date();
  const anio = now.getFullYear().toString();
  const mes = (now.getMonth() + 1).toString().padStart(2, '0');
  const dia = now.getDate().toString().padStart(2, '0');
  const prefijo = `${anio}${mes}${dia}`;

  let resto = '';
  for (let i = 0; i < 14; i++) {
    resto += Math.floor(Math.random() * 10);
  }

  return `${prefijo}${resto}`;
}

function formatFechaHora() {
  const now = new Date();
  const fecha = `${now.getDate().toString().padStart(2, '0')}/${(now.getMonth() + 1).toString().padStart(2, '0')}/${now.getFullYear()}`;
  const hora = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}:${now.getSeconds().toString().padStart(2, '0')}`;
  return `${fecha} ${hora}`;
}

function formatMonto(monto: number) {
  return Number(monto).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatTelefono(digitos: string) {
  const limpio = String(digitos || '').trim();

  if (/^\d{9}$/.test(limpio)) return `<span>${limpio}</span>`;

  if (/^\d{3}$/.test(limpio)) {
    const dotGroup = '<span class="dot-group"><span class="dot"></span><span class="dot"></span><span class="dot"></span></span>';
    return `${dotGroup}${dotGroup}<span>${limpio}</span>`;
  }

  return `<span>${limpio}</span>`;
}

function buildHtml({ monto, nombre, digitos, destino = 'plin' }: VoucherInput) {
  return {
    LOGO_CAJA: LOGO_CAJA,
    LOGO_RED: LOGO_PLIN,
    MONTO: formatMonto(monto),
    DESTINATARIO: String(nombre).toUpperCase(),
    TELEFONO: formatTelefono(digitos),
    OPERACION: randomOperacion(),
    FECHA_HORA: formatFechaHora(),
  };
}

@Component({
  selector: 'app-caja-voucher',
  templateUrl: './caja-voucher.component.html',
  styleUrl: './caja-voucher.component.scss',
  encapsulation: ViewEncapsulation.None,
})
export class CajaVoucherComponent {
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
      LOGO_CAJA: values.LOGO_CAJA,
      LOGO_RED: values.LOGO_RED,
      MONTO: this.sanitizer.bypassSecurityTrustHtml(String(values.MONTO)),
      DESTINATARIO: this.sanitizer.bypassSecurityTrustHtml(String(values.DESTINATARIO)),
      TELEFONO: this.sanitizer.bypassSecurityTrustHtml(String(values.TELEFONO)),
      OPERACION: this.sanitizer.bypassSecurityTrustHtml(String(values.OPERACION)),
      FECHA_HORA: this.sanitizer.bypassSecurityTrustHtml(String(values.FECHA_HORA)),
    };
  });
}
