import { useEffect, useState } from 'react';

const SHADOW_SHADER_MODULE = () =>
  import('@/assets/pages/_auth/shadow-shader.webp');

let cachedShaderSrc: string | null = null;
let shaderRevealSettled = false;

function decodeAuthShaderImage(src: string): Promise<void> {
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

function scheduleAuthShaderReveal(onReveal: () => void): void {
  requestAnimationFrame(() => {
    requestAnimationFrame(onReveal);
  });
}

export function useAuthShaderBackground() {
  const [imageSrc, setImageSrc] = useState<string | null>(cachedShaderSrc);
  const [isVisible, setIsVisible] = useState(shaderRevealSettled);

  useEffect(() => {
    if (cachedShaderSrc && shaderRevealSettled) {
      return;
    }

    let cancelled = false;

    void (async () => {
      const module = await SHADOW_SHADER_MODULE();
      const src = module.default;

      if (cancelled) {
        return;
      }

      cachedShaderSrc = src;
      setImageSrc(src);
      await decodeAuthShaderImage(src);

      if (cancelled) {
        return;
      }

      scheduleAuthShaderReveal(() => {
        if (!cancelled) {
          shaderRevealSettled = true;
          setIsVisible(true);
        }
      });
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  return { imageSrc, isVisible };
}
