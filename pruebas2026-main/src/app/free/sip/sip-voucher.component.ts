import { Component, ViewEncapsulation, computed, inject, input } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { VoucherInput } from '../utils/data/voucher-data';
import { escapeVoucherText } from '../utils/helpers/voucher.utils';

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

function randomOperacion() {
  return Math.floor(100000000 + Math.random() * 900000000).toString();
}

function formatFechaHora(fechaBase = new Date()) {
  const now = new Date(fechaBase);
  const dia = now.getDate().toString().padStart(2, '0');
  const mes = MESES[now.getMonth()];
  const anio = now.getFullYear();

  let horas = now.getHours();
  const minutos = now.getMinutes().toString().padStart(2, '0');
  const meridiano = horas >= 12 ? 'pm' : 'am';
  horas = horas % 12;
  horas = horas === 0 ? 12 : horas;

  return `${dia} ${mes} ${anio} - ${horas.toString().padStart(2, '0')}:${minutos} ${meridiano}`;
}

function formatMonto(monto: number) {
  return Number(monto).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function maskCelular(digitos: string) {
  const limpio = String(digitos || '').replace(/\D/g, '');
  if (!limpio) return '';

  const ultimos = limpio.slice(-3);
  return `••• ••• ${ultimos}`;
}

function buildHtml({ monto, nombre, digitos, destino = 'Sip', fecha }: VoucherInput) {
  return {
    MONTO: formatMonto(monto),
    NOMBRE: String(nombre || '').toUpperCase(),
    CELULAR: maskCelular(digitos),
    DESTINO: destino,
    FECHA_HORA: formatFechaHora(fecha),
    OPERACION: randomOperacion(),
  };
}

@Component({
  selector: 'app-sip-voucher',
  templateUrl: './sip-voucher.component.html',
  styleUrl: './sip-voucher.component.scss',
  encapsulation: ViewEncapsulation.None,
})
export class SipVoucherComponent {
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
      CELULAR: this.sanitizer.bypassSecurityTrustHtml(String(values.CELULAR)),
      DESTINO: this.sanitizer.bypassSecurityTrustHtml(String(values.DESTINO)),
      FECHA_HORA: this.sanitizer.bypassSecurityTrustHtml(String(values.FECHA_HORA)),
      OPERACION: this.sanitizer.bypassSecurityTrustHtml(String(values.OPERACION)),
    };
  });
}
