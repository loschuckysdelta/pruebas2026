export async function captureVoucher(element: HTMLElement, backgroundColor: string, name = 'pago'): Promise<File> {
  const { default: html2canvas } = await import('html2canvas');
  await document.fonts.ready;
  await Promise.allSettled(
    Array.from(element.querySelectorAll('img'), (img) =>
      img.complete && img.naturalWidth ? Promise.resolve() : img.decode(),
    ),
  );

  const canvas = await html2canvas(element, {
    backgroundColor,
    scale: Math.min(devicePixelRatio, 2),
    onclone: (_, clone) => {
      const surface = clone.querySelector<HTMLElement>('.voucher-surface');
      const body = surface?.querySelector<HTMLElement>('.voucher-body');

      if (surface && body && body.clientHeight && body.scrollHeight > body.clientHeight + 1) {
        const scale = body.getBoundingClientRect().height / body.clientHeight;
        surface.style.blockSize =
          Math.ceil(surface.getBoundingClientRect().height + (body.scrollHeight - body.clientHeight) * scale) + 'px';
        surface.style.maxBlockSize = 'none';
        body.scrollTop = 0;
      }
    },
  });
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((image) => (image ? resolve(image) : reject(new Error('No se pudo crear la imagen'))), 'image/png');
  });

  const safeName = name.toLowerCase().replace(/[^a-z0-9-]+/g, '-');
  return new File([blob], `voucher-${safeName}.png`, { type: 'image/png' });
}
