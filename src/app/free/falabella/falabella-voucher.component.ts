import { VoucherImageExitComponent } from '../utils/components/voucher-image-exit.component';
import { Component, ViewEncapsulation, computed, inject, input } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { VoucherInput } from '../utils/data/voucher-data';
import { escapeVoucherText } from '../utils/helpers/voucher.utils';

function formatFecha() {
  const now = new Date();
  const dia = now.getDate().toString().padStart(2, '0');
  const mes = (now.getMonth() + 1).toString().padStart(2, '0');
  return `${dia}/${mes}/${now.getFullYear()}`;
}

function formatHora() {
  const now = new Date();
  const horas = now.getHours().toString().padStart(2, '0');
  const minutos = now.getMinutes().toString().padStart(2, '0');
  return `${horas}:${minutos}`;
}

function formatMonto(monto: number) {
  return Number(monto).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function randomDigits(length: number) {
  let result = '';
  for (let i = 0; i < length; i++) {
    result += Math.floor(Math.random() * 10);
  }
  return result;
}

function generarCCI() {
  return randomDigits(20);
}

function generarNroOperacion() {
  return `0${randomDigits(11)}`;
}

function buildHtml({ monto, nombre, digitos, destino }: VoucherInput) {
  const digitosLimpios = String(digitos || '').trim();

  let celularRow = '';
  if (/^\d+$/.test(digitosLimpios) && digitosLimpios.length >= 3) {
    const ultimos3 = digitosLimpios.slice(-3);
    celularRow = `<div class="flex justify-content-between line-height-2 mb-2">
               <span class="label">Nro. celular</span>
               <span class="value">••••${ultimos3}</span>
            </div>`;
  }
  return {
    MONTO: formatMonto(monto),
    DESTINATARIO: nombre,
    CELULAR_ROW: celularRow,
    DESTINO: destino,
    CCI_DESTINO: generarCCI(),
    FECHA: formatFecha(),
    HORA: formatHora(),
    NRO_OPERACION: generarNroOperacion(),
  };
}

@Component({
  selector: 'app-falabella-voucher',
  imports: [VoucherImageExitComponent],
  templateUrl: './falabella-voucher.component.html',
  styleUrl: './falabella-voucher.component.scss',
  encapsulation: ViewEncapsulation.None,
})
export class FalabellaVoucherComponent {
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
      DESTINATARIO: this.sanitizer.bypassSecurityTrustHtml(String(values.DESTINATARIO)),
      CELULAR_ROW: this.sanitizer.bypassSecurityTrustHtml(String(values.CELULAR_ROW)),
      DESTINO: this.sanitizer.bypassSecurityTrustHtml(String(values.DESTINO)),
      CCI_DESTINO: this.sanitizer.bypassSecurityTrustHtml(String(values.CCI_DESTINO)),
      FECHA: this.sanitizer.bypassSecurityTrustHtml(String(values.FECHA)),
      HORA: this.sanitizer.bypassSecurityTrustHtml(String(values.HORA)),
      NRO_OPERACION: this.sanitizer.bypassSecurityTrustHtml(String(values.NRO_OPERACION)),
    };
  });
}
