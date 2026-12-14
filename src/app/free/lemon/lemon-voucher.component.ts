import { Component, ViewEncapsulation, computed, inject, input } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { VoucherInput } from '../utils/data/voucher-data';
import { escapeVoucherText } from '../utils/helpers/voucher.utils';

const CHECK_IMG = '/free/lemon/resources/check_lemon.png';
function randomOperacion() {
  const suffix = Math.floor(Math.random() * 100000)
    .toString()
    .padStart(5, '0');
  return `2026...${suffix}`;
}

function formatFecha() {
  const now = new Date();

  const meses = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

  const dia = now.getDate();
  const mes = meses[now.getMonth()];
  const anio = now.getFullYear();

  let horas = now.getHours();
  const minutos = now.getMinutes().toString().padStart(2, '0');

  const periodo = horas >= 12 ? 'PM' : 'AM';

  horas = horas % 12;
  horas = horas === 0 ? 12 : horas;

  return {
    fecha: `${dia} ${mes} ${anio}`,
    hora: `${horas}:${minutos} ${periodo}`,
  };
}

function formatMonto(monto: number) {
  return Number(monto).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function buildHtml({ monto, nombre, digitos, destino = 'YAPE' }: VoucherInput) {
  const { fecha, hora } = formatFecha();

  const digitosLimpios = String(digitos || '').trim();
  const celularDisplay = /^\d{3}$/.test(digitosLimpios) ? `*${digitosLimpios}` : '';

  const celularHtml = celularDisplay
    ? `<div class="operation-row">
        <span class="operation-label">N° de celular</span>
        <span class="operation-value">${celularDisplay}</span>
       </div>`
    : '';
  return {
    CHECK_IMG: CHECK_IMG,
    MONTO: formatMonto(monto),
    NOMBRE: nombre,
    FECHA: fecha,
    HORA: hora,
    CELULAR: celularHtml,
    DESTINO: destino.toUpperCase(),
    OPERACION: randomOperacion(),
  };
}

@Component({
  selector: 'app-lemon-voucher',
  templateUrl: './lemon-voucher.component.html',
  styleUrl: './lemon-voucher.component.scss',
  encapsulation: ViewEncapsulation.None,
})
export class LemonVoucherComponent {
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
      CHECK_IMG: values.CHECK_IMG,
      MONTO: this.sanitizer.bypassSecurityTrustHtml(String(values.MONTO)),
      NOMBRE: this.sanitizer.bypassSecurityTrustHtml(String(values.NOMBRE)),
      FECHA: this.sanitizer.bypassSecurityTrustHtml(String(values.FECHA)),
      HORA: this.sanitizer.bypassSecurityTrustHtml(String(values.HORA)),
      CELULAR: this.sanitizer.bypassSecurityTrustHtml(String(values.CELULAR)),
      DESTINO: this.sanitizer.bypassSecurityTrustHtml(String(values.DESTINO)),
      OPERACION: this.sanitizer.bypassSecurityTrustHtml(String(values.OPERACION)),
    };
  });
}
