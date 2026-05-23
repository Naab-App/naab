export function decodeAuthShaderImage(src: string): Promise<void> {
  return new Promise<void>((resolve) => {
    const image = new Image();
    image.decoding = 'async';

    const settle = () => {
      resolve();
    };

    image.onload = () => {
      if (typeof image.decode === 'function') {
        void image
          .decode()
          .catch(() => undefined)
          .finally(settle);

        return;
      }

      settle();
    };
    image.onerror = settle;
    image.src = src;

    if (image.complete && image.naturalWidth > 0) {
      image.onload?.(new Event('load'));
    }
  });
}

export function scheduleAuthShaderReveal(onReveal: () => void): void {
  requestAnimationFrame(() => {
    requestAnimationFrame(onReveal);
  });
}
