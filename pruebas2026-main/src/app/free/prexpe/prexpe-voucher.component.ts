import { VoucherImageExitComponent } from '../utils/components/voucher-image-exit.component';
import { Component, ViewEncapsulation, computed, inject, input } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { VoucherInput } from '../utils/data/voucher-data';
import { escapeVoucherText } from '../utils/helpers/voucher.utils';

function randomOperacion() {
  return Math.floor(100000000000 + Math.random() * 900000000000).toString();
}

function formatFecha() {
  const now = new Date();
  const dia = now.getDate().toString().padStart(2, '0');
  const mes = (now.getMonth() + 1).toString().padStart(2, '0');
  const anio = now.getFullYear();
  const horas = now.getHours().toString().padStart(2, '0');
  const minutos = now.getMinutes().toString().padStart(2, '0');
  return `${dia}/${mes}/${anio} - ${horas}:${minutos} hs.`;
}

function formatMonto(monto: number) {
  return Number(monto).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function buildHtml({ monto, nombre, destino = 'Yape' }: VoucherInput) {
  return {
    MONTO: formatMonto(monto),
    NOMBRE: nombre,
    DESTINO: destino,
    OPERACION: randomOperacion(),
    FECHA: formatFecha(),
  };
}

@Component({
  selector: 'app-prexpe-voucher',
  imports: [VoucherImageExitComponent],
  templateUrl: './prexpe-voucher.component.html',
  styleUrl: './prexpe-voucher.component.scss',
  encapsulation: ViewEncapsulation.None,
})
export class PrexpeVoucherComponent {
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
      OPERACION: this.sanitizer.bypassSecurityTrustHtml(String(values.OPERACION)),
      FECHA: this.sanitizer.bypassSecurityTrustHtml(String(values.FECHA)),
    };
  });
}
