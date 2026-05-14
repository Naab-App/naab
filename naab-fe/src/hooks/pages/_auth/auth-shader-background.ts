import { useEffect, useState } from 'react';

export function useAuthShaderBackground(imageSrc: string) {
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const markLoaded = () => {
      if (!cancelled) {
        setIsLoaded(true);
      }
    };

    const img = new Image();
    img.onload = markLoaded;
    img.onerror = markLoaded;
    img.src = imageSrc;

    if (img.complete) {
      markLoaded();
    }

    return () => {
      cancelled = true;
    };
  }, [imageSrc]);

  return { isLoaded };
}
