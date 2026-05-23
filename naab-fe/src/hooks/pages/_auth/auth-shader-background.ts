import { useEffect, useState } from 'react';
import {
  decodeAuthShaderImage,
  scheduleAuthShaderReveal
} from '@/utils/pages/_auth/auth-shader-image';

const SHADOW_SHADER_MODULE = () =>
  import('@/assets/pages/_auth/shadow-shader.webp');

let cachedShaderSrc: string | null = null;
let shaderRevealSettled = false;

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
