import { Component, ViewEncapsulation, computed, inject, input } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { VoucherInput } from '../utils/data/voucher-data';
import { escapeVoucherText } from '../utils/helpers/voucher.utils';

const BANNERS = ['/free/bcp/resources/banner_bcp_1.jpeg', '/free/bcp/resources/banner_bcp_2.jpeg'];

function getRandomBanner() {
  return BANNERS[Math.floor(Math.random() * BANNERS.length)];
}

const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

function randomOperacion() {
  return Math.floor(10000000 + Math.random() * 90000000).toString();
}

function formatFecha() {
  const now = new Date();
  const horas = now.getHours();
  const ampm = horas >= 12 ? 'pm' : 'am';
  const hora12 = (horas % 12 || 12).toString().padStart(2, '0');
  const minutos = now.getMinutes().toString().padStart(2, '0');
  return {
    fecha: `${DIAS[now.getDay()]}, ${now.getDate()} ${MESES[now.getMonth()]} ${now.getFullYear()}`,
    hora: `${hora12}:${minutos} ${ampm}`,
  };
}

function formatMonto(monto: number) {
  return Number(monto).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function buildHtml({ monto, nombre, digitos, destino = 'BCP' }: VoucherInput) {
  const { fecha, hora } = formatFecha();
  const operacion = randomOperacion();

  const celularHtml = digitos ? `<div class="bcp-gray text-sm">*** *** ${digitos}</div>` : '';
  return {
    MONTO: formatMonto(monto),
    NOMBRE: nombre,
    DIGITOS: celularHtml,
    DESTINO: destino,
    FECHA: fecha,
    HORA: hora,
    OPERACION: operacion,
    BANNER: getRandomBanner(),
  };
}

@Component({
  selector: 'app-bcp-voucher',
  templateUrl: './bcp-voucher.component.html',
  styleUrl: './bcp-voucher.component.scss',
  encapsulation: ViewEncapsulation.None,
})
export class BcpVoucherComponent {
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
      DIGITOS: this.sanitizer.bypassSecurityTrustHtml(String(values.DIGITOS)),
      DESTINO: this.sanitizer.bypassSecurityTrustHtml(String(values.DESTINO)),
      FECHA: this.sanitizer.bypassSecurityTrustHtml(String(values.FECHA)),
      HORA: this.sanitizer.bypassSecurityTrustHtml(String(values.HORA)),
      OPERACION: this.sanitizer.bypassSecurityTrustHtml(String(values.OPERACION)),
      BANNER: values.BANNER,
    };
  });
}
