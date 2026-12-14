import { DOCUMENT } from '@angular/common';
import { Injectable, Injector, afterNextRender, inject } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class VoucherThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly injector = inject(Injector);

  apply(color: string): () => void {
    const { body, head, documentElement } = this.document;

    const backgrounds = [documentElement, body].map(({ style }) => ({
      style,
      value: style.getPropertyValue('background-color'),
      priority: style.getPropertyPriority('background-color'),
    }));

    const viewport = head.querySelector<HTMLMetaElement>('meta[name="viewport"]');
    const previousViewport = viewport?.content;
    if (viewport && !/viewport-fit\s*=/.test(viewport.content)) viewport.content += ', viewport-fit=cover';
    const existing = head.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    const meta = existing ?? this.document.createElement('meta');
    const previous = meta.content;
    meta.name = 'theme-color';
    meta.content = color;

    if (!existing) head.append(meta);
    for (const { style } of backgrounds) style.setProperty('background-color', color);

    const resetScroll = afterNextRender(
      {
        write: () => this.document.defaultView?.scrollTo({ top: 0, behavior: 'instant' }),
      },
      { injector: this.injector },
    );

    return () => {
      resetScroll.destroy();
      for (const { style, value, priority } of backgrounds) style.setProperty('background-color', value, priority);
      if (viewport && previousViewport !== undefined) viewport.content = previousViewport;
      if (existing) existing.content = previous;
      else meta.remove();
    };
  }
}
