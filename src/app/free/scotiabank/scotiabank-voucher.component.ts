import { Component, ViewEncapsulation, computed, inject, input } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { VoucherInput } from '../utils/data/voucher-data';
import { escapeVoucherText } from '../utils/helpers/voucher.utils';

const LOGO_SCOTIA = '/free/scotiabank/resources/scotiabank.png';
const LOGO_PLIN = '/free/scotiabank/resources/plin.webp';
const MESES = ['ene.', 'feb.', 'mar.', 'abr.', 'may.', 'jun.', 'jul.', 'ago.', 'sep.', 'oct.', 'nov.', 'dic.'];

function randomOperacion() {
  const parte = () => Math.floor(100 + Math.random() * 900).toString();
  const larga = Math.floor(1000 + Math.random() * 9000).toString();
  return `${parte()}.${parte()}.${parte()}.${larga}`;
}

function formatFecha() {
  const now = new Date();
  const dia = now.getDate();
  const mes = MESES[now.getMonth()];
  const horas = now.getHours();
  const minutos = now.getMinutes().toString().padStart(2, '0');
  const ampm = horas >= 12 ? 'p. m.' : 'a. m.';
  const hora12 = (horas % 12 || 12).toString().padStart(2, '0');
  return {
    fecha: `${dia} ${mes}, ${hora12}:${minutos} ${ampm}`,
  };
}

function formatMonto(monto: number) {
  return Number(monto).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function buildHtml({ monto, nombre, digitos, mensaje = '', destino = 'Plin' }: VoucherInput) {
  const { fecha } = formatFecha();
  const operacion = randomOperacion();

  const digitosHtml = digitos ? `*** *** ${digitos}<br />${destino}` : destino;

  const mensajeRow = mensaje
    ? `<div class="row-item flex px-3 py-2 gap-3 text-sm">
            <span>Descripción</span>
            <span>${mensaje}</span>
         </div>`
    : '';
  return {
    MONTO: formatMonto(monto),
    NOMBRE: nombre,
    DIGITOS: digitosHtml,
    FECHA: fecha,
    OPERACION: operacion,
    MENSAJE: mensajeRow,
    LOGO_PLIN: LOGO_PLIN,
    LOGO_SCOTIA: LOGO_SCOTIA,
  };
}

@Component({
  selector: 'app-scotiabank-voucher',
  templateUrl: './scotiabank-voucher.component.html',
  styleUrl: './scotiabank-voucher.component.scss',
  encapsulation: ViewEncapsulation.None,
})
export class ScotiabankVoucherComponent {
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
      FECHA: this.sanitizer.bypassSecurityTrustHtml(String(values.FECHA)),
      OPERACION: this.sanitizer.bypassSecurityTrustHtml(String(values.OPERACION)),
      MENSAJE: this.sanitizer.bypassSecurityTrustHtml(String(values.MENSAJE)),
      LOGO_PLIN: values.LOGO_PLIN,
      LOGO_SCOTIA: values.LOGO_SCOTIA,
    };
  });
}
