import { useEffect, useLayoutEffect, useState } from 'react';
import { normalizeRemoteAssetUrl } from '@/utils/common/remote-assets';

interface CachedImageSrcPropsHook {
  keepPreviousWhileLoading?: boolean;
}

const loadedImageSrcs = new Set<string>();
const inFlightImagePrefetches = new Map<string, Promise<void>>();

function normalizeImageSrc(src: string | null | undefined): string | null {
  if (!src) {
    return null;
  }

  const normalizedSrc = normalizeRemoteAssetUrl(src);

  return normalizedSrc || null;
}

function shouldKeepPreviousImage(
  normalizedSrc: string | null,
  resolvedSrc: string | null,
  keepPreviousWhileLoading: boolean
): normalizedSrc is string {
  if (!normalizedSrc || !keepPreviousWhileLoading || !resolvedSrc) {
    return false;
  }

  if (resolvedSrc === normalizedSrc) {
    return false;
  }

  return !isImageSrcCached(normalizedSrc);
}

export function markImageSrcLoaded(src: string | null | undefined): void {
  const normalizedSrc = normalizeImageSrc(src);
  if (
    !normalizedSrc ||
    normalizedSrc.startsWith('blob:') ||
    normalizedSrc.startsWith('data:')
  ) {
    return;
  }

  loadedImageSrcs.add(normalizedSrc);
}

function decodeImageSrc(
  src: string,
  loadedSrc: string | null | undefined = src
): Promise<void> {
  if (typeof window === 'undefined') {
    markImageSrcLoaded(loadedSrc);

    return Promise.resolve();
  }

  return new Promise<void>((resolve) => {
    const image = new window.Image();
    let isSettled = false;

    const settle = () => {
      if (isSettled) {
        return;
      }

      isSettled = true;
      image.onload = null;
      image.onerror = null;
      resolve();
    };

    const handleLoad = () => {
      markImageSrcLoaded(loadedSrc);

      if (typeof image.decode === 'function') {
        void image
          .decode()
          .catch(() => undefined)
          .finally(settle);

        return;
      }

      settle();
    };

    image.onload = handleLoad;
    image.onerror = settle;
    image.decoding = 'async';
    image.src = src;

    if (image.complete && image.naturalWidth > 0) {
      handleLoad();
    }
  });
}

export function prefetchImageSrc(
  src: string | null | undefined
): Promise<void> {
  const normalizedSrc = normalizeImageSrc(src);

  if (
    !normalizedSrc ||
    normalizedSrc.startsWith('data:') ||
    normalizedSrc.startsWith('blob:') ||
    isImageSrcCached(normalizedSrc)
  ) {
    return Promise.resolve();
  }

  const existingPrefetch = inFlightImagePrefetches.get(normalizedSrc);
  if (existingPrefetch) {
    return existingPrefetch;
  }

  const prefetchPromise = decodeImageSrc(normalizedSrc, normalizedSrc).finally(
    () => {
      inFlightImagePrefetches.delete(normalizedSrc);
    }
  );

  inFlightImagePrefetches.set(normalizedSrc, prefetchPromise);

  return prefetchPromise;
}

export async function prefetchImageSrcs(
  srcs: Iterable<string | null | undefined>,
  options?: { concurrency?: number }
): Promise<void> {
  const queue = Array.from(srcs);
  const concurrency = Math.max(1, options?.concurrency ?? 6);
  let nextIndex = 0;

  const runWorker = async () => {
    while (nextIndex < queue.length) {
      const src = queue[nextIndex];
      nextIndex += 1;
      await prefetchImageSrc(src).catch(() => undefined);
    }
  };

  await Promise.all(
    Array.from({ length: Math.min(concurrency, queue.length) }, runWorker)
  );
}

export function isImageSrcCached(src: string | null | undefined): boolean {
  const normalizedSrc = normalizeImageSrc(src);
  if (!normalizedSrc) {
    return false;
  }

  if (normalizedSrc.startsWith('data:') || normalizedSrc.startsWith('blob:')) {
    return true;
  }

  return loadedImageSrcs.has(normalizedSrc);
}

export function useCachedImageSrc(
  src: string | null | undefined,
  props?: CachedImageSrcPropsHook
): string | null {
  const keepPreviousWhileLoading = props?.keepPreviousWhileLoading ?? true;
  const normalizedSrc = normalizeImageSrc(src);
  const [resolvedSrc, setResolvedSrc] = useState<string | null>(() => {
    return normalizedSrc;
  });

  useLayoutEffect(() => {
    if (
      !shouldKeepPreviousImage(
        normalizedSrc,
        resolvedSrc,
        keepPreviousWhileLoading
      )
    ) {
      setResolvedSrc(normalizedSrc);
    }
  }, [keepPreviousWhileLoading, normalizedSrc, resolvedSrc]);

  useEffect(() => {
    if (
      !shouldKeepPreviousImage(
        normalizedSrc,
        resolvedSrc,
        keepPreviousWhileLoading
      )
    ) {
      return;
    }

    if (typeof window === 'undefined') {
      setResolvedSrc(normalizedSrc);

      return undefined;
    }

    let isCancelled = false;

    void prefetchImageSrc(normalizedSrc).finally(() => {
      if (isCancelled) {
        return;
      }

      setResolvedSrc(normalizedSrc);
    });

    return () => {
      isCancelled = true;
    };
  }, [keepPreviousWhileLoading, normalizedSrc, resolvedSrc]);

  return resolvedSrc;
}
