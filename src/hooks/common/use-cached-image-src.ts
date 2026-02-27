import { useEffect, useState } from 'react';

const MAX_CACHED_IMAGES = 120;

const resolvedImageSrcCache = new Map<string, string>();
const inFlightImageRequests = new Map<string, Promise<string>>();

export function invalidateCachedImageSrc(src: string): void {
  const cached = resolvedImageSrcCache.get(src);
  if (cached) {
    if (cached.startsWith('blob:')) {
      URL.revokeObjectURL(cached);
    }
    resolvedImageSrcCache.delete(src);
  }
  inFlightImageRequests.delete(src);
}

function isHttpSource(src: string): boolean {
  return /^https?:\/\//i.test(src);
}

function isCrossOriginSource(src: string): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  try {
    const parsedUrl = new URL(src, window.location.href);

    return parsedUrl.origin !== window.location.origin;
  } catch {
    return false;
  }
}

function shouldUseInMemoryCache(src: string): boolean {
  return isHttpSource(src) && isCrossOriginSource(src);
}

function getCachedImageSrc(src: string): string | null {
  return resolvedImageSrcCache.get(src) ?? null;
}

export function isImageSrcCached(src: string | null | undefined): boolean {
  if (!src) return false;
  if (!shouldUseInMemoryCache(src)) return true;

  return resolvedImageSrcCache.has(src);
}

function setCachedImageSrc(src: string, resolvedSrc: string) {
  if (resolvedImageSrcCache.has(src)) {
    resolvedImageSrcCache.delete(src);
  }
  resolvedImageSrcCache.set(src, resolvedSrc);
  if (resolvedImageSrcCache.size <= MAX_CACHED_IMAGES) {
    return;
  }
  const oldestEntry = resolvedImageSrcCache.entries().next().value;
  if (!oldestEntry) {
    return;
  }
  const [oldestSource, oldestResolvedSource] = oldestEntry;
  resolvedImageSrcCache.delete(oldestSource);
  if (oldestResolvedSource.startsWith('blob:')) {
    URL.revokeObjectURL(oldestResolvedSource);
  }
}

function loadCachedImageSrc(src: string): Promise<string> {
  const cachedSrc = getCachedImageSrc(src);
  if (cachedSrc) {
    return Promise.resolve(cachedSrc);
  }
  const inFlightRequest = inFlightImageRequests.get(src);
  if (inFlightRequest) {
    return inFlightRequest;
  }
  const request = fetch(src, {
    cache: 'default',
    mode: 'cors'
  })
    .then((response) => {
      if (!response.ok) {
        throw new Error(`Image request failed: ${response.status}`);
      }

      return response.blob();
    })
    .then((blob) => {
      const objectUrl = URL.createObjectURL(blob);
      setCachedImageSrc(src, objectUrl);

      return objectUrl;
    })
    .finally(() => {
      inFlightImageRequests.delete(src);
    });
  inFlightImageRequests.set(src, request);

  return request;
}

function resolveInitialSrc(src: string | null | undefined): string | null {
  if (!src) {
    return null;
  }
  if (!shouldUseInMemoryCache(src)) {
    return src;
  }

  return getCachedImageSrc(src);
}

interface UseCachedImageSrcOptions {
  keepPreviousWhileLoading?: boolean;
}

export function useCachedImageSrc(
  src: string | null | undefined,
  options?: UseCachedImageSrcOptions
): string | null {
  const keepPreviousWhileLoading = options?.keepPreviousWhileLoading ?? true;
  const [resolvedSrc, setResolvedSrc] = useState<string | null>(() =>
    resolveInitialSrc(src)
  );

  useEffect(() => {
    let isCancelled = false;
    if (!src) {
      setResolvedSrc(null);

      return;
    }
    if (!shouldUseInMemoryCache(src)) {
      setResolvedSrc(src);

      return;
    }
    const cachedSrc = getCachedImageSrc(src);
    if (cachedSrc) {
      setResolvedSrc(cachedSrc);

      return;
    }
    if (!keepPreviousWhileLoading) {
      setResolvedSrc(null);
    }
    void loadCachedImageSrc(src)
      .then((nextResolvedSrc) => {
        if (!isCancelled) {
          setResolvedSrc(nextResolvedSrc);
        }
      })
      .catch(() => {
        if (!isCancelled) {
          setResolvedSrc(src);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [src, keepPreviousWhileLoading]);

  return resolvedSrc;
}
