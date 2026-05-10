import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  fetchCachedRemoteAssetBlob,
  isRemoteAssetCached,
  normalizeRemoteAssetUrl,
  shouldUseRemoteAssetQuery
} from '@/utils/common/remote-assets';

interface CachedImageSrcPropsHook {
  keepPreviousWhileLoading?: boolean;
}

const loadedImageSrcs = new Set<string>();
const inFlightImagePrefetches = new Map<string, Promise<void>>();
const maxIdleSharedRemoteObjectUrls = 300;

interface SharedRemoteObjectUrlEntry {
  blob: Blob;
  objectUrl: string;
  refCount: number;
  lastUsedAt: number;
}

interface SharedRemoteObjectUrlHandle {
  blob: Blob;
  cacheKey: string;
  objectUrl: string;
}

const sharedRemoteObjectUrls = new Map<string, SharedRemoteObjectUrlEntry[]>();

function removeSharedRemoteObjectUrlEntry(
  cacheKey: string,
  entry: SharedRemoteObjectUrlEntry
): void {
  const entries = sharedRemoteObjectUrls.get(cacheKey);
  if (!entries) {
    return;
  }

  const nextEntries = entries.filter((item) => item !== entry);
  if (nextEntries.length > 0) {
    sharedRemoteObjectUrls.set(cacheKey, nextEntries);
  } else {
    sharedRemoteObjectUrls.delete(cacheKey);
  }

  URL.revokeObjectURL(entry.objectUrl);
}

function pruneIdleSharedRemoteObjectUrls(): void {
  const idleEntries: Array<{
    cacheKey: string;
    entry: SharedRemoteObjectUrlEntry;
  }> = [];

  for (const [cacheKey, entries] of sharedRemoteObjectUrls) {
    for (const entry of entries) {
      if (entry.refCount === 0) {
        idleEntries.push({ cacheKey, entry });
      }
    }
  }

  const overflowCount = idleEntries.length - maxIdleSharedRemoteObjectUrls;
  if (overflowCount <= 0) {
    return;
  }

  idleEntries.sort((a, b) => a.entry.lastUsedAt - b.entry.lastUsedAt);

  for (const { cacheKey, entry } of idleEntries.slice(0, overflowCount)) {
    removeSharedRemoteObjectUrlEntry(cacheKey, entry);
  }
}

function getSharedRemoteObjectUrl(cacheKey: string, blob: Blob): string | null {
  return (
    sharedRemoteObjectUrls.get(cacheKey)?.find((entry) => entry.blob === blob)
      ?.objectUrl ?? null
  );
}

function hasSharedRemoteObjectUrl(cacheKey: string): boolean {
  return !!sharedRemoteObjectUrls.get(cacheKey)?.length;
}

function retainExistingSharedRemoteObjectUrl(
  cacheKey: string
): SharedRemoteObjectUrlHandle | null {
  const entries = sharedRemoteObjectUrls.get(cacheKey);
  if (!entries?.length) {
    return null;
  }

  const now = Date.now();
  const entry = entries.reduce((latest, item) =>
    item.lastUsedAt > latest.lastUsedAt ? item : latest
  );

  entry.refCount += 1;
  entry.lastUsedAt = now;

  return { blob: entry.blob, cacheKey, objectUrl: entry.objectUrl };
}

function retainSharedRemoteObjectUrl(
  cacheKey: string,
  blob: Blob
): SharedRemoteObjectUrlHandle {
  const now = Date.now();
  const existing = sharedRemoteObjectUrls
    .get(cacheKey)
    ?.find((entry) => entry.blob === blob);

  if (existing) {
    existing.refCount += 1;
    existing.lastUsedAt = now;

    return { blob, cacheKey, objectUrl: existing.objectUrl };
  }

  const objectUrl = URL.createObjectURL(blob);
  const entries = sharedRemoteObjectUrls.get(cacheKey) ?? [];

  entries.push({
    blob,
    objectUrl,
    refCount: 1,
    lastUsedAt: now
  });
  sharedRemoteObjectUrls.set(cacheKey, entries);
  pruneIdleSharedRemoteObjectUrls();

  return { blob, cacheKey, objectUrl };
}

function warmSharedRemoteObjectUrl(cacheKey: string, blob: Blob): string {
  const existing = sharedRemoteObjectUrls
    .get(cacheKey)
    ?.find((entry) => entry.blob === blob);

  if (existing) {
    existing.lastUsedAt = Date.now();

    return existing.objectUrl;
  }

  const objectUrl = URL.createObjectURL(blob);
  const entries = sharedRemoteObjectUrls.get(cacheKey) ?? [];

  entries.push({
    blob,
    objectUrl,
    refCount: 0,
    lastUsedAt: Date.now()
  });
  sharedRemoteObjectUrls.set(cacheKey, entries);
  pruneIdleSharedRemoteObjectUrls();

  return objectUrl;
}

function releaseSharedRemoteObjectUrl(
  handle: SharedRemoteObjectUrlHandle | null
): void {
  if (!handle) {
    return;
  }

  const existing = sharedRemoteObjectUrls
    .get(handle.cacheKey)
    ?.find((entry) => entry.objectUrl === handle.objectUrl);

  if (!existing) {
    return;
  }

  if (existing.refCount > 1) {
    existing.refCount -= 1;
    existing.lastUsedAt = Date.now();

    return;
  }

  existing.refCount = 0;
  existing.lastUsedAt = Date.now();
  pruneIdleSharedRemoteObjectUrls();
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

function isImageSrcWarmed(normalizedSrc: string): boolean {
  if (normalizedSrc.startsWith('data:') || normalizedSrc.startsWith('blob:')) {
    return true;
  }

  if (shouldUseRemoteAssetQuery(normalizedSrc)) {
    return (
      loadedImageSrcs.has(normalizedSrc) &&
      hasSharedRemoteObjectUrl(normalizedSrc)
    );
  }

  return loadedImageSrcs.has(normalizedSrc);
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
    isImageSrcWarmed(normalizedSrc)
  ) {
    return Promise.resolve();
  }

  const existingPrefetch = inFlightImagePrefetches.get(normalizedSrc);
  if (existingPrefetch) {
    return existingPrefetch;
  }

  const prefetchPromise = (async () => {
    if (shouldUseRemoteAssetQuery(normalizedSrc)) {
      const blob = await fetchCachedRemoteAssetBlob(normalizedSrc);
      const objectUrl = warmSharedRemoteObjectUrl(normalizedSrc, blob);

      await decodeImageSrc(objectUrl, normalizedSrc);

      return;
    }

    await decodeImageSrc(normalizedSrc, normalizedSrc);
  })().finally(() => {
    inFlightImagePrefetches.delete(normalizedSrc);
  });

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

  return (
    loadedImageSrcs.has(normalizedSrc) || isRemoteAssetCached(normalizedSrc)
  );
}

export function useCachedImageSrc(
  src: string | null | undefined,
  props?: CachedImageSrcPropsHook
): string | null {
  const keepPreviousWhileLoading = props?.keepPreviousWhileLoading ?? true;
  const normalizedSrc = normalizeImageSrc(src);
  const shouldLoadRemoteAsset =
    !!normalizedSrc && shouldUseRemoteAssetQuery(normalizedSrc);

  const remoteBlobRef = useRef<Blob | null>(null);
  const remoteObjectUrlHandleRef = useRef<SharedRemoteObjectUrlHandle | null>(
    null
  );
  const [remoteObjectUrl, setRemoteObjectUrl] = useState<string | null>(null);
  const [remoteLoadFailed, setRemoteLoadFailed] = useState(false);

  const [resolvedSrc, setResolvedSrc] = useState<string | null>(() => {
    return normalizedSrc;
  });

  useLayoutEffect(() => {
    if (!shouldLoadRemoteAsset || !normalizedSrc) {
      releaseSharedRemoteObjectUrl(remoteObjectUrlHandleRef.current);
      remoteObjectUrlHandleRef.current = null;
      remoteBlobRef.current = null;

      setRemoteObjectUrl(null);
      setRemoteLoadFailed(false);

      return;
    }

    let isCancelled = false;

    setRemoteLoadFailed(false);

    const existingHandle = retainExistingSharedRemoteObjectUrl(normalizedSrc);
    if (existingHandle) {
      releaseSharedRemoteObjectUrl(remoteObjectUrlHandleRef.current);
      remoteBlobRef.current = existingHandle.blob;
      remoteObjectUrlHandleRef.current = existingHandle;
      setRemoteObjectUrl(existingHandle.objectUrl);

      return () => {
        isCancelled = true;
      };
    }

    void fetchCachedRemoteAssetBlob(normalizedSrc)
      .then((blob) => {
        if (isCancelled) return;

        if (remoteBlobRef.current === blob) {
          setRemoteObjectUrl(getSharedRemoteObjectUrl(normalizedSrc, blob));

          return;
        }

        releaseSharedRemoteObjectUrl(remoteObjectUrlHandleRef.current);
        remoteBlobRef.current = blob;
        remoteObjectUrlHandleRef.current = retainSharedRemoteObjectUrl(
          normalizedSrc,
          blob
        );
        setRemoteObjectUrl(remoteObjectUrlHandleRef.current.objectUrl);
      })
      .catch(() => {
        if (!isCancelled) {
          setRemoteLoadFailed(true);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [normalizedSrc, shouldLoadRemoteAsset]);

  useEffect(() => {
    return () => {
      releaseSharedRemoteObjectUrl(remoteObjectUrlHandleRef.current);
      remoteObjectUrlHandleRef.current = null;
      remoteBlobRef.current = null;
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
  }, [
    keepPreviousWhileLoading,
    normalizedSrc,
    resolvedSrc,
    shouldLoadRemoteAsset
  ]);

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

    if (remoteLoadFailed) {
      return normalizedSrc;
    }

    return null;
  }

  return resolvedSrc;
}
