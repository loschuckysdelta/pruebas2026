import { Component, ViewEncapsulation, computed, inject, input } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { VoucherInput } from '../utils/data/voucher-data';
import { escapeVoucherText } from '../utils/helpers/voucher.utils';

const CDN_LOGO = '/free/yape/resources/yape.png';
const CDN_CHAT = '/free/yape/resources/chat.png';

const personajesRanges = [
  { max: 19.99, file: '10.jpg' },
  { max: 49.99, file: '20.jpg' },
  { max: 99.99, file: '50.jpg' },
  { max: 199.99, file: '100.jpg' },
  { max: Infinity, file: '200.jpg' },
];

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

const bannerFiles = [
  '/free/yape/resources/1.webp',
  '/free/yape/resources/10.webp',
  '/free/yape/resources/11.webp',
  '/free/yape/resources/12.webp',
  '/free/yape/resources/13.webp',
  '/free/yape/resources/14.webp',
  '/free/yape/resources/15.webp',
  '/free/yape/resources/16.webp',
  '/free/yape/resources/17.webp',
  '/free/yape/resources/18.webp',
  '/free/yape/resources/19.webp',
  '/free/yape/resources/2.webp',
  '/free/yape/resources/20.webp',
  '/free/yape/resources/3.webp',
  '/free/yape/resources/4.webp',
  '/free/yape/resources/5.webp',
  '/free/yape/resources/6.webp',
  '/free/yape/resources/7.webp',
  '/free/yape/resources/8.webp',
  '/free/yape/resources/9.webp',
];

function getRandomBanner() {
  return bannerFiles[Math.floor(Math.random() * bannerFiles.length)];
}

function randomOperacion() {
  return Math.floor(10000000 + Math.random() * 90000000).toString();
}

function formatFecha() {
  const now = new Date();
  const horas = now.getHours();
  const ampm = horas >= 12 ? 'p. m.' : 'a. m.';
  return {
    fecha: `${now.getDate().toString().padStart(2, '0')} ${MESES[now.getMonth()]}. ${now.getFullYear()}`,
    hora: `${(horas % 12 || 12).toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')} ${ampm}`,
  };
}

function formatMonto(monto: number) {
  const numero = Number(String(monto).replace(/,/g, ''));

  return Number.isInteger(numero)
    ? numero.toLocaleString('en-US')
    : numero.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
}

function getPersonajeImg(monto: number) {
  const numero = Number(monto) || 0;
  const { file } = personajesRanges.find((r) => numero <= r.max)!;
  return '/free/yape/resources/' + file;
}

function buildHtml({ monto, nombre, digitos, mensaje = '', destino = 'Yape' }: VoucherInput) {
  const { fecha, hora } = formatFecha();
  const operacion = randomOperacion();
  const [d1, d2, d3] = operacion.slice(-3).split('');

  const mostrarDigitos = !!digitos && /^\d{3}$/.test(String(digitos));
  const mostrarCodigo = destino.toLowerCase() === 'yape';

  const mensajeHtml = mensaje
    ? `<div class="bg-yape-message py-2 px-1 border-round-lg mt-3 flex gap-2 align-items-center">
        <div class="mx-1 flex">
          <img src="${CDN_CHAT}" alt="" width="16">
        </div>
        <div class="font-semibold text-xs" style="color: #403554;">
          ${mensaje}
        </div>
      </div>`
    : '';

  const celularHtml = mostrarDigitos
    ? `<div class="flex justify-content-between text-sm mt-2">
        <span>Nro. de celular</span>
        <span class="font-medium">*** *** ${digitos}</span>
      </div>`
    : '';

  const codigoHtml = mostrarCodigo
    ? `<div class="flex align-items-center justify-content-between mt-2">
        <div class="flex align-items-center gap-2 text-uxs font-semibold"
          style="color: var(--yape-text-label); letter-spacing: 0.5px;">
          <span>CÓDIGO DE SEGURIDAD</span>
          <svg style="width: 1.20rem; height: 1.20rem; color: #06C7B1;" viewBox="0 0 24 24"
            xmlns="http://www.w3.org/2000/svg">
            <path fill-rule="evenodd" clip-rule="evenodd" fill="currentColor"
              d="M4.929 19.07A10 10 0 0 0 12 22c5.522 0 10-4.477 10-10S17.522 2 12 2 2 6.478 2 12a10 10 0 0 0 2.929 7.07M13 8a1 1 0 1 1-2 0 1 1 0 0 1 2 0m-2 3a1 1 0 1 1 2 0v5a1 1 0 0 1-2 0z" />
          </svg>
        </div>
        <div class="my-1 flex" style="gap: 5px;">
          <div class="box-code"><span class="font-bold">${d1}</span></div>
          <div class="box-code"><span class="font-bold">${d2}</span></div>
          <div class="box-code"><span class="font-bold">${d3}</span></div>
        </div>
      </div>
      <div class="border-botton mt-2"></div>`
    : '';
  return {
    MONTO: formatMonto(monto),
    NOMBRE: nombre,
    FECHA: fecha,
    HORA: hora,
    CELULAR: celularHtml,
    OPERACION: operacion,
    MENSAJE: mensajeHtml,
    DESTINO: destino,
    CODIGO_SEGURIDAD: codigoHtml,
    CDN_LOGO: CDN_LOGO,
    PERSONAJE: getPersonajeImg(monto),
    CDN_BANNER: getRandomBanner(),
  };
}

@Component({
  selector: 'app-yape-voucher',
  templateUrl: './yape-voucher.component.html',
  styleUrl: './yape-voucher.component.scss',
  encapsulation: ViewEncapsulation.None,
})
export class YapeVoucherComponent {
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
      FECHA: this.sanitizer.bypassSecurityTrustHtml(String(values.FECHA)),
      HORA: this.sanitizer.bypassSecurityTrustHtml(String(values.HORA)),
      CELULAR: this.sanitizer.bypassSecurityTrustHtml(String(values.CELULAR)),
      OPERACION: this.sanitizer.bypassSecurityTrustHtml(String(values.OPERACION)),
      MENSAJE: this.sanitizer.bypassSecurityTrustHtml(String(values.MENSAJE)),
      DESTINO: this.sanitizer.bypassSecurityTrustHtml(String(values.DESTINO)),
      CODIGO_SEGURIDAD: this.sanitizer.bypassSecurityTrustHtml(String(values.CODIGO_SEGURIDAD)),
      CDN_LOGO: values.CDN_LOGO,
      PERSONAJE: values.PERSONAJE,
      CDN_BANNER: values.CDN_BANNER,
    };
  });
}
