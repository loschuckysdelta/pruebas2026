import { Component, ViewEncapsulation, computed, inject, input } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { VoucherInput } from '../utils/data/voucher-data';
import { escapeVoucherText } from '../utils/helpers/voucher.utils';

const CDN_LOGO_BANK = '/free/ibk/resources/interbank.png';
const CDN_LOGO_PLIN = '/free/ibk/resources/plin.webp';
const MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

function randomOperacion() {
  return Math.floor(10000000 + Math.random() * 90000000).toString();
}

function formatFecha() {
  const now = new Date();
  const horas = now.getHours();
  const ampm = horas >= 12 ? 'PM' : 'AM';
  return {
    fecha: `${now.getDate()} ${MESES[now.getMonth()]} ${now.getFullYear()}`,
    hora: `${(horas % 12 || 12).toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')} ${ampm}`,
  };
}

function formatMonto(monto: number) {
  return Number(monto).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function buildHtml({ monto, nombre, digitos, destino = 'Plin' }: VoucherInput) {
  const { fecha, hora } = formatFecha();
  const digitosLimpios = String(digitos || '').trim();
  const es3 = /^\d{3}$/.test(digitosLimpios);
  const es9 = /^\d{9}$/.test(digitosLimpios);
  return {
    MONTO: formatMonto(monto),
    NOMBRE: nombre,
    CELULAR: es3 ? `<span class="voucher-phone-dots">••• •••</span> ${digitosLimpios}` : es9 ? digitosLimpios : '',
    SEPARADOR: es3 || es9 ? ' - ' : '',
    DESTINO: destino,
    FECHA: fecha,
    HORA: hora,
    OPERACION: randomOperacion(),
    CDN_LOGO_BANK: CDN_LOGO_BANK,
    CDN_LOGO_PLIN: CDN_LOGO_PLIN,
  };
}

@Component({
  selector: 'app-ibk-voucher',
  templateUrl: './ibk-voucher.component.html',
  styleUrl: './ibk-voucher.component.scss',
  encapsulation: ViewEncapsulation.None,
})
export class IbkVoucherComponent {
  readonly data = input.required<VoucherInput>();
  readonly ratio = input('680 / 860');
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
      CELULAR: this.sanitizer.bypassSecurityTrustHtml(String(values.CELULAR)),
      SEPARADOR: this.sanitizer.bypassSecurityTrustHtml(String(values.SEPARADOR)),
      DESTINO: this.sanitizer.bypassSecurityTrustHtml(String(values.DESTINO)),
      FECHA: this.sanitizer.bypassSecurityTrustHtml(String(values.FECHA)),
      HORA: this.sanitizer.bypassSecurityTrustHtml(String(values.HORA)),
      OPERACION: this.sanitizer.bypassSecurityTrustHtml(String(values.OPERACION)),
      CDN_LOGO_BANK: values.CDN_LOGO_BANK,
      CDN_LOGO_PLIN: values.CDN_LOGO_PLIN,
    };
  });
}
