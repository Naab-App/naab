import { useEffect, useLayoutEffect, useState } from 'react';
import { normalizeRemoteAssetUrl } from '@/utils/common/remote-assets';

interface CachedImageSrcPropsHook {
  keepPreviousWhileLoading?: boolean;
}

const loadedImageSrcs = new Set<string>();
const inFlightImageLoads = new Map<string, Promise<void>>();

function normalizeImageSrc(src: string | null | undefined): string | null {
  if (!src) return null;

  return normalizeRemoteAssetUrl(src) || null;
}

function isEphemeralImageSrc(src: string): boolean {
  return src.startsWith('blob:') || src.startsWith('data:');
}

export function markImageSrcLoaded(src: string | null | undefined): void {
  const normalizedSrc = normalizeImageSrc(src);
  if (normalizedSrc && !isEphemeralImageSrc(normalizedSrc)) {
    loadedImageSrcs.add(normalizedSrc);
  }
}

function decodeImageSrc(src: string): Promise<void> {
  return new Promise<void>((resolve) => {
    const image = new Image();
    let settled = false;
    const settle = () => {
      if (settled) return;
      settled = true;
      image.onload = null;
      image.onerror = null;
      resolve();
    };
    const handleLoad = () => {
      markImageSrcLoaded(src);
      if (typeof image.decode === 'function') {
        void image.decode().catch(() => undefined).finally(settle);

        return;
      }
      settle();
    };

    image.onload = handleLoad;
    image.onerror = settle;
    image.decoding = 'async';
    image.src = src;
    if (image.complete && image.naturalWidth > 0) handleLoad();
  });
}

function loadImageSrc(src: string | null | undefined): Promise<void> {
  const normalizedSrc = normalizeImageSrc(src);
  if (!normalizedSrc || isImageSrcCached(normalizedSrc)) {
    return Promise.resolve();
  }

  const existingLoad = inFlightImageLoads.get(normalizedSrc);
  if (existingLoad) return existingLoad;

  const loadPromise = decodeImageSrc(normalizedSrc).finally(() => {
    inFlightImageLoads.delete(normalizedSrc);
  });
  inFlightImageLoads.set(normalizedSrc, loadPromise);

  return loadPromise;
}

export function isImageSrcCached(src: string | null | undefined): boolean {
  const normalizedSrc = normalizeImageSrc(src);

  return (
    !!normalizedSrc &&
    (isEphemeralImageSrc(normalizedSrc) || loadedImageSrcs.has(normalizedSrc))
  );
}

export function useCachedImageSrc(
  src: string | null | undefined,
  props?: CachedImageSrcPropsHook
): string | null {
  const keepPreviousWhileLoading = props?.keepPreviousWhileLoading ?? true;
  const normalizedSrc = normalizeImageSrc(src);
  const [resolvedSrc, setResolvedSrc] = useState<string | null>(
    () => normalizedSrc
  );
  const keepPrevious =
    keepPreviousWhileLoading &&
    !!normalizedSrc &&
    !!resolvedSrc &&
    resolvedSrc !== normalizedSrc &&
    !isImageSrcCached(normalizedSrc);

  useLayoutEffect(() => {
    if (!keepPrevious) {
      setResolvedSrc(normalizedSrc);
    }
  }, [keepPrevious, normalizedSrc]);

  useEffect(() => {
    if (!keepPrevious || !normalizedSrc) return;

    let cancelled = false;
    void loadImageSrc(normalizedSrc).finally(() => {
      if (!cancelled) {
        setResolvedSrc(normalizedSrc);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [keepPrevious, normalizedSrc]);

  return resolvedSrc;
}
