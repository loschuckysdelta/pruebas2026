import { Component } from '@angular/core';

@Component({
  selector: 'app-voucher-watermark',
  template: `
    <div class="watermark" aria-hidden="true">
      @for (row of rows; track row) {
        <span>DEMOSTRACION SIN VALIDEZ</span>
      }
    </div>
    <span class="sr-only">Demostración sin validez</span>
  `,
  styles: `
    :host {
      position: absolute;
      inset: 0;
      z-index: 100;
      pointer-events: none;
    }
    .watermark {
      display: grid;
      grid-template-rows: repeat(3, 1fr);
      height: 100%;
      overflow: hidden;
    }
    .watermark span {
      align-self: center;
      justify-self: center;
      transform: rotate(-24deg);
      white-space: nowrap;
      font:
        900 clamp(0.75rem, 4.6cqw, 1.5rem)/1.35 system-ui,
        sans-serif;
      letter-spacing: 0.04em;
      color: #840022;
      background: rgb(255 255 255 / 23%);
      box-shadow: 0 0 0 1px rgb(132 0 34 / 30%);
      padding: 0.3em 0.6em;
    }
    .sr-only {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
    }
  `,
})
export class VoucherWatermarkComponent {
  protected readonly rows = [0, 1, 2];
}
