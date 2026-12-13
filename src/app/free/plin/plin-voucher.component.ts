import { Component, ViewEncapsulation, computed, inject, input } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { VoucherInput } from '../utils/data/voucher-data';
import { escapeVoucherText } from '../utils/helpers/voucher.utils';


const MESES = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];

function randomOperacion() {
  return Math.floor(10000000 + Math.random() * 90000000).toString();
}

function formatFecha() {
  const now = new Date();
  const horas = now.getHours();
  const ampm = horas >= 12 ? "PM" : "AM";
  return {
    fecha: `${now.getDate().toString().padStart(2, "0")} ${MESES[now.getMonth()]} ${now.getFullYear()}`,
    hora: `${(horas % 12 || 12).toString().padStart(2, "0")}:${now.getMinutes().toString().padStart(2, "0")} ${ampm}`,
  };
}

function formatMonto(monto: number) {
  return Number(monto).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function buildHtml({ monto, nombre, digitos, destino = "Plin" }: VoucherInput) {
  const { fecha, hora } = formatFecha();
  const digitosLimpios = String(digitos || "").trim();

  let celularHtml = "";
  if (/^\d{3}$/.test(digitosLimpios)) {
    celularHtml = `••• ••• ${digitosLimpios} - `;
  } else if (/^\d{9}$/.test(digitosLimpios)) {
    const formateado = (digitosLimpios.match(/.{1,3}/g) ?? []).join(" ");
    celularHtml = `${formateado} - `;
  }
  return {
    MONTO: formatMonto(monto),
    NOMBRE: nombre,
    CELULAR: celularHtml,
    DESTINO: destino,
    FECHA: `${fecha} · ${hora}`,
    OPERACION: randomOperacion(),
  };
}

@Component({
  selector: 'app-plin-voucher',
  templateUrl: './plin-voucher.component.html',
  styleUrl: './plin-voucher.component.scss',
  encapsulation: ViewEncapsulation.None,
})
export class PlinVoucherComponent {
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
      FECHA: this.sanitizer.bypassSecurityTrustHtml(String(values.FECHA)),
      OPERACION: values.OPERACION,
    };
  });

  protected async copyOperation() {
    try {
      await navigator.clipboard?.writeText(this.fields().OPERACION);
    } catch {
      // The operation code remains selectable if clipboard access is denied.
    }
  }
}
