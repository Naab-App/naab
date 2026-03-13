import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  getCachedRemoteAssetBlob,
  invalidateCachedRemoteAsset,
  isRemoteAssetCached,
  remoteAssetQueryOptions,
  shouldUseRemoteAssetQuery
} from '@/utils/common/remote-assets';

interface UseCachedImageSrcOptions {
  keepPreviousWhileLoading?: boolean;
}

function revokeObjectUrl(url: string | null) {
  if (url?.startsWith('blob:')) {
    URL.revokeObjectURL(url);
  }
}

export function invalidateCachedImageSrc(src: string): void {
  invalidateCachedRemoteAsset(src);
}

export function isImageSrcCached(src: string | null | undefined): boolean {
  return isRemoteAssetCached(src);
}

export function useCachedImageSrc(
  src: string | null | undefined,
  options?: UseCachedImageSrcOptions
): string | null {
  const keepPreviousWhileLoading = options?.keepPreviousWhileLoading ?? true;
  const shouldUseQuery = shouldUseRemoteAssetQuery(src);
  const objectUrlRef = useRef<string | null>(null);
  const [resolvedSrc, setResolvedSrc] = useState<string | null>(() => {
    if (!src) {
      return null;
    }

    if (!shouldUseQuery) {
      return src;
    }

    const cachedBlob = getCachedRemoteAssetBlob(src);
    if (!cachedBlob) {
      return null;
    }

    const objectUrl = URL.createObjectURL(cachedBlob);

    objectUrlRef.current = objectUrl;

    return objectUrl;
  });
  const queryOptions = remoteAssetQueryOptions(src ?? '');
  const imageQuery = useQuery({
    ...queryOptions,
    enabled: shouldUseQuery
  });

  useLayoutEffect(() => {
    if (!src) {
      revokeObjectUrl(objectUrlRef.current);
      objectUrlRef.current = null;
      setResolvedSrc(null);

      return;
    }

    if (!shouldUseQuery) {
      revokeObjectUrl(objectUrlRef.current);
      objectUrlRef.current = null;
      setResolvedSrc(src);

      return;
    }

    if (imageQuery.data) {
      const nextObjectUrl = URL.createObjectURL(imageQuery.data);

      revokeObjectUrl(objectUrlRef.current);
      objectUrlRef.current = nextObjectUrl;
      setResolvedSrc(nextObjectUrl);

      return;
    }

    if (imageQuery.isError) {
      revokeObjectUrl(objectUrlRef.current);
      objectUrlRef.current = null;
      setResolvedSrc(src);

      return;
    }

    if (!keepPreviousWhileLoading) {
      revokeObjectUrl(objectUrlRef.current);
      objectUrlRef.current = null;
      setResolvedSrc(null);
    }
  }, [
    imageQuery.data,
    imageQuery.isError,
    keepPreviousWhileLoading,
    shouldUseQuery,
    src
  ]);

  useEffect(() => {
    return () => {
      revokeObjectUrl(objectUrlRef.current);
      objectUrlRef.current = null;
    };
  }, []);

  return resolvedSrc;
}
