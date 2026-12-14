import { VoucherImageExitComponent } from '../utils/components/voucher-image-exit.component';
import { Component, ViewEncapsulation, computed, inject, input } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { VoucherInput } from '../utils/data/voucher-data';
import { escapeVoucherText } from '../utils/helpers/voucher.utils';

function formatFecha() {
  const now = new Date();
  return `${now.getDate()}/${now.getMonth() + 1}/${now.getFullYear()}`;
}

function formatHora() {
  const now = new Date();
  const horas = now.getHours().toString().padStart(2, '0');
  const minutos = now.getMinutes().toString().padStart(2, '0');
  const segundos = now.getSeconds().toString().padStart(2, '0');
  return `${horas}:${minutos}:${segundos}`;
}

function formatMonto(monto: number) {
  return Number(monto).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function buildHtml({ monto, nombre, digitos, destino }: VoucherInput) {
  const digitosLimpios = String(digitos || '').trim();

  let celularValue = '';
  if (/^\d{3}$/.test(digitosLimpios)) {
    celularValue = `*** *** ${digitosLimpios}`;
  } else if (/^\d{9}$/.test(digitosLimpios)) {
    celularValue = digitosLimpios;
  }

  const celularRow = celularValue
    ? `<div class="flex justify-content-between align-items-center mb-3 line-height-2">
               <div class="label">Teléfono destinatario</div>
               <div class="value">${celularValue}</div>
            </div>`
    : '';
  return {
    MONTO: formatMonto(monto),
    TITULAR: nombre,
    DESTINO: destino,
    FECHA: formatFecha(),
    HORA: formatHora(),
    CELULAR_ROW: celularRow,
  };
}

@Component({
  selector: 'app-ripley-voucher',
  imports: [VoucherImageExitComponent],
  templateUrl: './ripley-voucher.component.html',
  styleUrl: './ripley-voucher.component.scss',
  encapsulation: ViewEncapsulation.None,
})
export class RipleyVoucherComponent {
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
      TITULAR: this.sanitizer.bypassSecurityTrustHtml(String(values.TITULAR)),
      DESTINO: this.sanitizer.bypassSecurityTrustHtml(String(values.DESTINO)),
      FECHA: this.sanitizer.bypassSecurityTrustHtml(String(values.FECHA)),
      HORA: this.sanitizer.bypassSecurityTrustHtml(String(values.HORA)),
      CELULAR_ROW: this.sanitizer.bypassSecurityTrustHtml(String(values.CELULAR_ROW)),
    };
  });
}
