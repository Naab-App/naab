import { useQuery } from '@tanstack/react-query';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  invalidateCachedRemoteAsset,
  isRemoteAssetCached,
  normalizeRemoteAssetUrl,
  prefetchCachedRemoteAsset,
  remoteAssetQueryOptions,
  shouldUseRemoteAssetQuery
} from '@/utils/common/remote-assets';

interface UseCachedImageSrcOptions {
  keepPreviousWhileLoading?: boolean;
}

const loadedImageSrcs = new Set<string>();
const inFlightImagePrefetches = new Map<string, Promise<void>>();
const sharedRemoteObjectUrls = new Map<
  Blob,
  { objectUrl: string; refCount: number }
>();

function getSharedRemoteObjectUrl(blob: Blob): string | null {
  return sharedRemoteObjectUrls.get(blob)?.objectUrl ?? null;
}

function retainSharedRemoteObjectUrl(blob: Blob): string {
  const existing = sharedRemoteObjectUrls.get(blob);
  if (existing) {
    existing.refCount += 1;

    return existing.objectUrl;
  }

  const objectUrl = URL.createObjectURL(blob);
  sharedRemoteObjectUrls.set(blob, {
    objectUrl,
    refCount: 1
  });

  return objectUrl;
}

function releaseSharedRemoteObjectUrl(blob: Blob | null): void {
  if (!blob) {
    return;
  }

  const existing = sharedRemoteObjectUrls.get(blob);
  if (!existing) {
    return;
  }

  if (existing.refCount > 1) {
    existing.refCount -= 1;

    return;
  }

  URL.revokeObjectURL(existing.objectUrl);
  sharedRemoteObjectUrls.delete(blob);
}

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

  if (shouldUseRemoteAssetQuery(normalizedSrc)) {
    return prefetchCachedRemoteAsset(normalizedSrc);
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

  if (normalizedSrc.startsWith('data:') || normalizedSrc.startsWith('blob:')) {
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
  const shouldLoadRemoteAsset =
    Boolean(normalizedSrc) && shouldUseRemoteAssetQuery(normalizedSrc);

  const remoteAssetQuery = useQuery({
    ...remoteAssetQueryOptions(normalizedSrc ?? ''),
    enabled: shouldLoadRemoteAsset
  });

  const remoteBlobRef = useRef<Blob | null>(null);
  const [remoteObjectUrl, setRemoteObjectUrl] = useState<string | null>(null);

  const [resolvedSrc, setResolvedSrc] = useState<string | null>(() => {
    return normalizedSrc;
  });

  useLayoutEffect(() => {
    if (!shouldLoadRemoteAsset) {
      if (remoteBlobRef.current) {
        releaseSharedRemoteObjectUrl(remoteBlobRef.current);
        remoteBlobRef.current = null;
      }

      setRemoteObjectUrl(null);

      return;
    }

    if (!remoteAssetQuery.data) {
      return;
    }

    if (remoteBlobRef.current === remoteAssetQuery.data) {
      setRemoteObjectUrl(getSharedRemoteObjectUrl(remoteAssetQuery.data));

      return;
    }

    releaseSharedRemoteObjectUrl(remoteBlobRef.current);
    remoteBlobRef.current = remoteAssetQuery.data;

    const next = retainSharedRemoteObjectUrl(remoteAssetQuery.data);
    setRemoteObjectUrl(next);
  }, [remoteAssetQuery.data, shouldLoadRemoteAsset]);

  useEffect(() => {
    return () => {
      if (remoteBlobRef.current) {
        releaseSharedRemoteObjectUrl(remoteBlobRef.current);
        remoteBlobRef.current = null;
      }
    };
  }, []);

  useLayoutEffect(() => {
    if (shouldLoadRemoteAsset) {
      return;
    }
    if (
      !shouldKeepPreviousImage(
        normalizedSrc,
        resolvedSrc,
        keepPreviousWhileLoading
      )
    ) {
      setResolvedSrc(normalizedSrc);
    }
  }, [keepPreviousWhileLoading, normalizedSrc, resolvedSrc, shouldLoadRemoteAsset]);

  useEffect(() => {
    if (shouldLoadRemoteAsset) {
      return;
    }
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
  }, [
    keepPreviousWhileLoading,
    normalizedSrc,
    resolvedSrc,
    shouldLoadRemoteAsset
  ]);

  if (shouldLoadRemoteAsset) {
    if (remoteObjectUrl) {
      return remoteObjectUrl;
    }

    if (remoteAssetQuery.isError) {
      return normalizedSrc;
    }

    return null;
  }

  return resolvedSrc;
}
