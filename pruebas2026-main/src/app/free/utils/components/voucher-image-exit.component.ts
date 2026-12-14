import { Component, input } from '@angular/core';

interface ExitArea {
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
  share?: boolean;
}

@Component({
  selector: 'app-voucher-image-exit',
  template: `
    <div class="image-map" [class.cover]="cover()" [class.centered]="centered()">
      @for (area of areas(); track area.label) {
        <button
          type="button"
          [attr.data-voucher-back]="area.share ? null : ''"
          [attr.data-voucher-share]="area.share ? '' : null"
          [attr.aria-label]="area.label"
          [style.left.%]="area.x"
          [style.top.%]="area.y"
          [style.width.%]="area.width"
          [style.height.%]="area.height"></button>
      }
    </div>
  `,
  styles: `
    :host {
      position: absolute;
      inset: 0;
      z-index: 99;
      pointer-events: none;
    }
    .image-map {
      position: absolute;
      top: 0;
      left: 50%;
      width: min(100cqw, calc(100cqh * 1320 / 2868));
      aspect-ratio: 1320 / 2868;
      transform: translateX(-50%);
    }
    .cover {
      width: max(100cqw, calc(100cqh * 1320 / 2868));
    }
    .centered {
      top: 50%;
      transform: translate(-50%, -50%);
    }
    button {
      position: absolute;
      transform: translate(-50%, -50%);
      border: 0;
      border-radius: 0.5rem;
      padding: 0;
      background: transparent;
      pointer-events: auto;
    }
    button:focus-visible {
      outline: 2px solid #a60030;
      outline-offset: 2px;
    }
  `,
})
export class VoucherImageExitComponent {
  readonly areas = input.required<ExitArea[]>();
  readonly cover = input(false);
  readonly centered = input(false);
}
