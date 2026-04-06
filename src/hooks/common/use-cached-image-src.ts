import { useEffect, useLayoutEffect, useState } from 'react';
import {
  invalidateCachedRemoteAsset,
  isRemoteAssetCached,
  normalizeRemoteAssetUrl
} from '@/utils/common/remote-assets';

interface UseCachedImageSrcOptions {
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

  if (typeof window === 'undefined') {
    return Promise.resolve();
  }

  const prefetchPromise = new Promise<void>((resolve) => {
    const image = new window.Image();

    image.onload = () => {
      markImageSrcLoaded(normalizedSrc);
      resolve();
    };
    image.onerror = () => {
      resolve();
    };

    image.decoding = 'async';
    image.src = normalizedSrc;
  }).finally(() => {
    inFlightImagePrefetches.delete(normalizedSrc);
  });

  inFlightImagePrefetches.set(normalizedSrc, prefetchPromise);

  return prefetchPromise;
}

export function invalidateCachedImageSrc(src: string): void {
  const normalizedSrc = normalizeImageSrc(src);
  if (normalizedSrc) {
    loadedImageSrcs.delete(normalizedSrc);
  }

  invalidateCachedRemoteAsset(src);
}

export function isImageSrcCached(src: string | null | undefined): boolean {
  const normalizedSrc = normalizeImageSrc(src);
  if (!normalizedSrc) {
    return false;
  }

  if (
    normalizedSrc.startsWith('data:') ||
    normalizedSrc.startsWith('blob:')
  ) {
    return true;
  }

  return (
    loadedImageSrcs.has(normalizedSrc) || isRemoteAssetCached(normalizedSrc)
  );
}

export function useCachedImageSrc(
  src: string | null | undefined,
  options?: UseCachedImageSrcOptions
): string | null {
  const keepPreviousWhileLoading = options?.keepPreviousWhileLoading ?? true;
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
