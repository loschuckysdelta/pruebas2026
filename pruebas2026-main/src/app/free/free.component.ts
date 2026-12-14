import { Component, DestroyRef, ElementRef, Injector, Type, afterNextRender, inject, isDevMode, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NgComponentOutlet } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subscription, timer } from 'rxjs';

import { AccountService } from '../account/account.service';
import { TelegramEntryComponent } from '../account/telegram-entry.component';

import { VOUCHERS, VoucherInput, getVoucherByKey, getVoucherRatio } from './utils/data/voucher-data';
import { VoucherWatermarkComponent } from './utils/components/voucher-watermark.component';
import { VOUCHER_COMPONENTS } from './utils/data/voucher-components';
import { captureVoucher } from './utils/helpers/voucher-share';
import { VoucherThemeService } from './utils/services/voucher-theme.service';
const AD_SECONDS = 5;
const IS_DEV = isDevMode();

@Component({
  selector: 'app-free',
  standalone: true,
  imports: [FormsModule, NgComponentOutlet, VoucherWatermarkComponent, TelegramEntryComponent],
  templateUrl: './free.component.html',
  styleUrl: './free.component.scss',
})
export class FreeComponent {
  protected readonly accounts = inject(AccountService);
  readonly vouchers = VOUCHERS;
  readonly getVoucherRatio = getVoucherRatio;
  selectedVoucher = this.vouchers[0];
  result: { component: Type<unknown>; background: string; inputs: { data: VoucherInput; ratio: string } } | null = null;
  protected readonly sharing = signal(false);
  protected readonly voucherReady = signal(false);
  protected readonly shareMessage = signal('');
  private readonly injector = inject(Injector);
  private readonly captureTarget = viewChild<ElementRef<HTMLElement>>('voucherCapture');
  private readonly theme = inject(VoucherThemeService);
  private restoreTheme?: () => void;
  private shareFile?: File;
  private capturePending?: Promise<File>;
  protected get canShareFromHeader(): boolean {
    if (this.selectedVoucher.key === 'ibk') return true;
    const target = this.captureTarget()?.nativeElement;
    return !!target?.querySelector('[data-voucher-share]') && !target.querySelector('[data-voucher-back]');
  }

  monto: number | null = null;
  nombre = '';
  digitos = '';
  mensaje = '';
  destino = '';

  onVoucherChange(key: string): void {
    this.selectedVoucher = getVoucherByKey(key) ?? this.vouchers[0];
    this.result = null;
  }

  isDigitosRequired(): boolean {
    return !this.selectedVoucher.cantidad.includes(0);
  }

  getDigitosMaxLength(): number {
    return Math.max(...this.selectedVoucher.cantidad);
  }

  getDigitosPlaceholder(): string {
    return this.isDigitosRequired() ? `Últimos ${this.selectedVoucher.cantidad.join(' o ')} dígitos` : 'No requiere dígitos';
  }

  onDigitosChange(value: string, input: HTMLInputElement): void {
    const clean = (value ?? '').replace(/\D/g, '');
    this.digitos = clean;
    if (input.value !== clean) input.value = clean;
  }

  onMontoChange(value: number | null, input: HTMLInputElement): void {
    if (!/^\d{0,6}(\.\d{0,2})?$/.test(input.value)) {
      input.value = this.monto === null ? '' : String(this.monto);
      return;
    }
    this.monto = value;
  }

  blockInvalidKeys(event: KeyboardEvent): void {
    if (['e', 'E', '+', '-'].includes(event.key)) event.preventDefault();
  }

  get voucherDigits(): string {
    if (!this.isDigitosRequired()) return '';
    if (this.getDigitosMaxLength() === 3 && /^\d{9}$/.test(this.digitos)) return this.digitos.slice(-3);
    return this.digitos;
  }

  get canGenerate(): boolean {
    return (
      !!VOUCHER_COMPONENTS[this.selectedVoucher.key] &&
      this.monto !== null &&
      Number.isFinite(this.monto) &&
      this.monto > 0 &&
      !!this.nombre.trim() &&
      (!this.isDigitosRequired() || (/^\d+$/.test(this.voucherDigits) && this.selectedVoucher.cantidad.includes(this.voucherDigits.length)))
    );
  }

  protected readonly checkingAdblock = signal(false);
  private readonly adblockModal = viewChild.required<ElementRef<HTMLDialogElement>>('adblockModal');

  async generate(): Promise<void> {
    if (!this.accounts.account() || this.checkingAdblock() || this.isAdRunning() || !this.canGenerate || this.monto === null) return;

    const voucher = {
      component: VOUCHER_COMPONENTS[this.selectedVoucher.key],
      background: this.selectedVoucher.background,
      inputs: {
        ratio: this.getVoucherRatio(this.selectedVoucher.key),
        data: {
          monto: this.monto,
          nombre: this.nombre.trim(),
          digitos: this.voucherDigits,
          mensaje: this.mensaje.trim(),
          destino: this.destino.trim() || this.selectedVoucher.default,
        },
      },
    };

    if (FreeComponent.showAds) {
      this.checkingAdblock.set(true);
      try {
        const { default: detectAdblock } = await import('adblock-detect');
        const blocked = await new Promise<boolean>((resolve) => detectAdblock(resolve));
        if (this.destroyRef.destroyed) return;
        if (blocked) {
          this.adblockModal().nativeElement.showModal();
          return;
        }
      } catch {
        // A detector loading error is not confirmation that ads are blocked.
      } finally {
        this.checkingAdblock.set(false);
      }
    }
    if (this.destroyRef.destroyed) return;
    this.showAdThen(() => {
      this.restoreTheme = this.theme.apply(voucher.background);
      this.voucherReady.set(false);
      this.result = voucher;
      afterNextRender(
        () => {
          if (this.result !== voucher) return;
          const target = this.captureTarget()?.nativeElement;
          if (target) {
            void this.waitForVoucherAssets(target).then(() => {
              if (this.result === voucher && !this.destroyRef.destroyed) this.voucherReady.set(true);
            });
          } else {
            this.voucherReady.set(true);
          }
          if (/iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) {
            if (target && (this.canShareFromHeader || target.querySelector('[data-voucher-share]'))) {
              void this.prepareShareFile(target, voucher.background).catch(() => {});
            }
          }
        },
        { injector: this.injector },
      );
    });
  }

  private async waitForVoucherAssets(target: HTMLElement): Promise<void> {
    const images = Array.from(target.querySelectorAll('img'));
    const body = target.querySelector('.voucher-body');
    const background = body && getComputedStyle(body).backgroundImage.match(/^url\(["']?(.*?)["']?\)$/)?.[1];
    if (background) {
      const image = new Image();
      image.src = background;
      images.push(image);
    }
    let deadline: ReturnType<typeof setTimeout> | undefined;
    try {
      await Promise.race([
        Promise.allSettled([document.fonts.ready, ...images.map((image) => image.decode())]),
        new Promise<void>((resolve) => {
          deadline = setTimeout(resolve, 350);
        }),
      ]);
    } finally {
      clearTimeout(deadline);
    }
  }

  closeResult(): void {
    this.result = null;
    this.restoreTheme?.();
    this.restoreTheme = undefined;
    this.shareFile = undefined;
    this.capturePending = undefined;
    this.shareMessage.set('');
  }

  ngOnDestroy(): void {
    this.restoreTheme?.();
  }

  onVoucherClick(event: MouseEvent): void {
    if (!(event.target instanceof Element)) return;
    if (event.target.closest('button[data-voucher-back]')) this.closeResult();
    else if (event.target.closest('button[data-voucher-share]')) void this.shareVoucher();
  }

  protected async shareVoucher(): Promise<void> {
    const result = this.result;
    const target = this.captureTarget()?.nativeElement;
    if (!result || !target || this.sharing()) return;
    if (!this.canShareFromHeader && !target.querySelector('[data-voucher-share]')) return;
    this.sharing.set(true);
    this.shareMessage.set('');
    try {
      const file = this.shareFile ?? (await this.prepareShareFile(target, result.background));
      if (this.result !== result || this.destroyRef.destroyed) return;
      this.shareFile = file;
      const data = { files: [file] };
      if (navigator.share && (!navigator.canShare || navigator.canShare(data))) {
        if (navigator.userActivation?.isActive === false) {
          this.shareMessage.set('Imagen lista. Pulsa Compartir de nuevo.');
          return;
        }
        await navigator.share(data);
      } else {
        this.saveImage();
      }
      this.shareMessage.set('');
    } catch (error) {
      if (this.result === result) {
        const name = (error as Error).name;
        if (name !== 'AbortError' && name !== 'NotAllowedError') console.error('No se pudo compartir el voucher', error);
        this.shareMessage.set(name === 'AbortError' ? '' : this.shareFile ? 'Pulsa Compartir de nuevo.' : 'No se pudo preparar la imagen. Vuelve a intentarlo.');
      }
    } finally {
      this.sharing.set(false);
    }
  }

  private prepareShareFile(target: HTMLElement, background: string): Promise<File> {
    if (this.capturePending) return this.capturePending;
    const result = this.result;
    const capture = captureVoucher(target, background, this.selectedVoucher.key)
      .then((file) => {
        if (this.result === result && !this.destroyRef.destroyed) this.shareFile = file;
        return file;
      })
      .finally(() => {
        if (this.capturePending === capture) this.capturePending = undefined;
      });
    this.capturePending = capture;
    return capture;
  }

  private saveImage(): void {
    if (!this.shareFile) return;
    const url = URL.createObjectURL(this.shareFile);
    const link = document.createElement('a');
    link.href = url;
    link.download = this.shareFile.name;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
  }

  // ───── Publicidad ─────
  static readonly showAds = !IS_DEV;
  protected readonly adRemaining = signal(0);
  private readonly adDialog = viewChild.required<ElementRef<HTMLDialogElement>>('voucherAd');
  private readonly destroyRef = inject(DestroyRef);
  private adTimer?: Subscription;

  private isAdRunning(): boolean {
    return this.adRemaining() > 0;
  }

  private showAdThen(onDone: () => void): void {
    if (!FreeComponent.showAds) {
      onDone();
      return;
    }

    const deadline = performance.now() + AD_SECONDS * 1000;
    this.adRemaining.set(AD_SECONDS);
    this.adDialog().nativeElement.showModal();
    this.adTimer = timer(0, 100)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        const remaining = Math.ceil((deadline - performance.now()) / 1000);
        if (remaining > 0) {
          this.adRemaining.set(remaining);
          return;
        }
        this.closeAd();
        onDone();
      });
  }

  protected closeAdblock(): void {
    this.adblockModal().nativeElement.close();
  }

  protected closeAd(event?: Event): void {
    event?.preventDefault();
    this.adTimer?.unsubscribe();
    this.adRemaining.set(0);
    this.adDialog().nativeElement.close();
  }
}
