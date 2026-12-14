import { Component, ViewEncapsulation, computed, inject, input } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { VoucherInput } from '../utils/data/voucher-data';
import { escapeVoucherText } from '../utils/helpers/voucher.utils';

const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

function randomOperacion() {
  const chars = '0123456789ABCDEF';
  return Array.from({ length: 12 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
}

function randomCuentaOrigen() {
  return Math.floor(1000 + Math.random() * 9000).toString();
}

function formatFecha() {
  const now = new Date();
  const dia = now.getDate().toString().padStart(2, '0');
  const mes = MESES[now.getMonth()];
  const anio = now.getFullYear();
  const horas = now.getHours().toString().padStart(2, '0');
  const minutos = now.getMinutes().toString().padStart(2, '0');
  return {
    fecha: `${dia} ${mes} ${anio}`,
    hora: `${horas}:${minutos}`,
  };
}

function formatMonto(monto: number) {
  return Number(monto).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function buildHtml({ monto, nombre, digitos, destino = 'BBVA Perú' }: VoucherInput) {
  const { fecha, hora } = formatFecha();
  const operacion = randomOperacion();
  const cuentaOrigen = randomCuentaOrigen();

  const digitosHtml = digitos ? `<div class="text-right font-bold text-black font-italic">•${digitos}</div>` : '';
  return {
    MONTO: formatMonto(monto),
    NOMBRE: nombre,
    DIGITOS: digitosHtml,
    DESTINO: destino,
    FECHA: fecha,
    HORA: hora,
    OPERACION: operacion,
    CUENTA_ORIGEN: cuentaOrigen,
  };
}

@Component({
  selector: 'app-bbva-voucher',
  templateUrl: './bbva-voucher.component.html',
  styleUrl: './bbva-voucher.component.scss',
  encapsulation: ViewEncapsulation.None,
})
export class BbvaVoucherComponent {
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
      CUENTA_ORIGEN: this.sanitizer.bypassSecurityTrustHtml(String(values.CUENTA_ORIGEN)),
    };
  });
}
