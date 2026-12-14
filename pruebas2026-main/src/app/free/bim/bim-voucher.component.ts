import { Component, ViewEncapsulation, computed, inject, input } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { VoucherInput } from '../utils/data/voucher-data';
import { escapeVoucherText } from '../utils/helpers/voucher.utils';

const BIM_LOGO = '/free/bim/resources/logo-bim.png';
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

function randomOperacion() {
  const now = new Date();
  const pad = (n: number, l = 2) => String(n).padStart(l, '0');
  const fecha = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}`;
  const hora = `${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
  const random = Math.floor(100000 + Math.random() * 900000).toString();
  return `${fecha}${hora}${random}`;
}

function formatFecha() {
  const now = new Date();
  const horas = now.getHours();
  const ampm = horas >= 12 ? 'p. m.' : 'a. m.';
  return `${now.getDate()} ${MESES[now.getMonth()]}. ${now.getFullYear()} ${(horas % 12 || 12).toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')} ${ampm}`;
}

function formatMonto(monto: number) {
  return Number(monto).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function buildHtml({ monto, nombre, digitos, mensaje = '', destino = 'Bim' }: VoucherInput) {
  const fecha = formatFecha();
  const operacion = randomOperacion();

  const celularHtml = digitos && /^\d{3}$/.test(String(digitos)) ? `<div class="mb-2"><span>Número de celular:</span><span>*** *** ${digitos}</span></div>` : '';

  const comentarioHtml = mensaje ? `<div class="mb-2"><span>Comentario:</span><span>${mensaje}</span></div>` : '';
  return {
    MONTO: formatMonto(monto),
    NOMBRE: nombre,
    DESTINO: destino.toUpperCase(),
    CELULAR: celularHtml,
    COMENTARIO: comentarioHtml,
    FECHA: fecha,
    OPERACION: operacion,
    CDN_LOGO: BIM_LOGO,
  };
}

@Component({
  selector: 'app-bim-voucher',
  templateUrl: './bim-voucher.component.html',
  styleUrl: './bim-voucher.component.scss',
  encapsulation: ViewEncapsulation.None,
})
export class BimVoucherComponent {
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
      NOMBRE: this.sanitizer.bypassSecurityTrustHtml(String(values.NOMBRE)),
      DESTINO: this.sanitizer.bypassSecurityTrustHtml(String(values.DESTINO)),
      CELULAR: this.sanitizer.bypassSecurityTrustHtml(String(values.CELULAR)),
      COMENTARIO: this.sanitizer.bypassSecurityTrustHtml(String(values.COMENTARIO)),
      FECHA: this.sanitizer.bypassSecurityTrustHtml(String(values.FECHA)),
      OPERACION: this.sanitizer.bypassSecurityTrustHtml(String(values.OPERACION)),
      CDN_LOGO: values.CDN_LOGO,
    };
  });
}
