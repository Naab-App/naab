import { GC_TIME } from '@/api/common/constants';
import { appEnv } from '@/config/env';
import { queryClient as defaultQueryClient } from '@/integrations/tanstack-query/root-provider';
import { type QueryClient, queryOptions } from '@tanstack/react-query';

const REMOTE_ASSET_QUERY_KEY = ['remote-assets'] as const;

export const remoteAssetKeys = {
  all: REMOTE_ASSET_QUERY_KEY,
  detail: (url: string) =>
    [...REMOTE_ASSET_QUERY_KEY, normalizeRemoteAssetUrl(url)] as const
};

interface RemoteAssetClientOptions {
  queryClient?: QueryClient;
}

interface FetchCachedImageDataUriOptions extends RemoteAssetClientOptions {
  grayscale?: boolean;
}

function isDataOrBlobUrl(url: string): boolean {
  return url.startsWith('data:') || url.startsWith('blob:');
}

function isHttpUrl(url: string): boolean {
  return /^https?:\/\//i.test(url);
}

function resolveQueryClient(options?: RemoteAssetClientOptions): QueryClient {
  return options?.queryClient ?? defaultQueryClient;
}

export function normalizeRemoteAssetUrl(url: string): string {
  const trimmedUrl = url.trim();
  if (!trimmedUrl) {
    return '';
  }

  if (isDataOrBlobUrl(trimmedUrl)) {
    return trimmedUrl;
  }

  try {
    return new URL(trimmedUrl).toString();
  } catch {
    const apiBaseUrl = appEnv.VITE_API_BASE_URL;

    if (apiBaseUrl) {
      try {
        return new URL(trimmedUrl, apiBaseUrl).toString();
      } catch {
        void 0;
      }
    }

    if (typeof window !== 'undefined') {
      try {
        return new URL(trimmedUrl, window.location.origin).toString();
      } catch {
        return trimmedUrl;
      }
    }

    return trimmedUrl;
  }
}

export function shouldUseRemoteAssetQuery(
  url: string | null | undefined
): boolean {
  if (!url) {
    return false;
  }

  return isHttpUrl(normalizeRemoteAssetUrl(url));
}

async function fetchRemoteAssetBlobFn(url: string): Promise<Blob> {
  const normalizedUrl = normalizeRemoteAssetUrl(url);
  const fetchers = [
    () => fetch(normalizedUrl, { cache: 'default' }),
    () =>
      fetch(normalizedUrl, {
        cache: 'default',
        credentials: 'include'
      })
  ];

  let lastError: Error | null = null;

  for (const fetchAsset of fetchers) {
    try {
      const response = await fetchAsset();
      if (!response.ok) {
        lastError = new Error(
          `Remote asset request failed: ${response.status}`
        );

        continue;
      }

      return await response.blob();
    } catch (error) {
      lastError =
        error instanceof Error
          ? error
          : new Error('Failed to load remote asset');
    }
  }

  throw lastError ?? new Error('Failed to load remote asset');
}

export function remoteAssetQueryOptions(url: string) {
  const normalizedUrl = normalizeRemoteAssetUrl(url);

  return queryOptions({
    queryKey: remoteAssetKeys.detail(normalizedUrl),
    queryFn: () => fetchRemoteAssetBlobFn(normalizedUrl),
    staleTime: Number.POSITIVE_INFINITY,
    gcTime: GC_TIME.LONG,
    retry: false,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false
  });
}

export function getCachedRemoteAssetBlob(
  url: string | null | undefined,
  options?: RemoteAssetClientOptions
): Blob | null {
  const normalizedUrl = normalizeRemoteAssetUrl(url ?? '');

  if (!isHttpUrl(normalizedUrl)) {
    return null;
  }

  return (
    resolveQueryClient(options).getQueryData<Blob>(
      remoteAssetKeys.detail(normalizedUrl)
    ) ?? null
  );
}

export async function fetchCachedRemoteAssetBlob(
  url: string,
  options?: RemoteAssetClientOptions
): Promise<Blob> {
  const normalizedUrl = normalizeRemoteAssetUrl(url);

  if (isDataOrBlobUrl(normalizedUrl)) {
    const response = await fetch(normalizedUrl);

    return response.blob();
  }

  if (!shouldUseRemoteAssetQuery(normalizedUrl)) {
    throw new Error('Remote asset query requires an HTTP(S) URL');
  }

  return resolveQueryClient(options).fetchQuery(
    remoteAssetQueryOptions(normalizedUrl)
  );
}

export async function prefetchCachedRemoteAsset(
  url: string,
  options?: RemoteAssetClientOptions
): Promise<void> {
  if (!shouldUseRemoteAssetQuery(url)) {
    return;
  }

  await resolveQueryClient(options).prefetchQuery(remoteAssetQueryOptions(url));
}

export function isRemoteAssetCached(
  url: string | null | undefined,
  options?: RemoteAssetClientOptions
): boolean {
  if (!url) {
    return false;
  }

  if (!shouldUseRemoteAssetQuery(url)) {
    return true;
  }

  return (
    resolveQueryClient(options).getQueryState(remoteAssetKeys.detail(url))
      ?.status === 'success'
  );
}

export function invalidateCachedRemoteAsset(
  url: string,
  options?: RemoteAssetClientOptions
): void {
  if (!shouldUseRemoteAssetQuery(url)) {
    return;
  }

  resolveQueryClient(options).removeQueries({
    queryKey: remoteAssetKeys.detail(url),
    exact: true
  });
}

async function convertBlobToDataUri(blob: Blob): Promise<string | null> {
  return new Promise((resolve) => {
    const reader = new FileReader();

    reader.onloadend = () =>
      resolve(typeof reader.result === 'string' ? reader.result : null);
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(blob);
  });
}

async function convertBlobToGrayscaleDataUri(
  blob: Blob
): Promise<string | null> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return convertBlobToDataUri(blob);
  }

  const imageUrl = URL.createObjectURL(blob);

  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new window.Image();

      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error('Failed to load image'));
      element.src = imageUrl;
    });

    const width = Math.max(1, image.naturalWidth || image.width || 1);
    const height = Math.max(1, image.naturalHeight || image.height || 1);
    const canvas = document.createElement('canvas');

    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext('2d');
    if (!context) {
      return convertBlobToDataUri(blob);
    }

    context.drawImage(image, 0, 0, width, height);

    const imageData = context.getImageData(0, 0, width, height);
    const { data } = imageData;

    for (let index = 0; index < data.length; index += 4) {
      const red = data[index];
      const green = data[index + 1];
      const blue = data[index + 2];
      const grayscale = Math.round(red * 0.299 + green * 0.587 + blue * 0.114);

      data[index] = grayscale;
      data[index + 1] = grayscale;
      data[index + 2] = grayscale;
    }

    context.putImageData(imageData, 0, 0);

    return canvas.toDataURL(blob.type || 'image/png');
  } catch {
    return convertBlobToDataUri(blob);
  } finally {
    URL.revokeObjectURL(imageUrl);
  }
}

export async function fetchCachedImageDataUri(
  url: string,
  options?: FetchCachedImageDataUriOptions
): Promise<string | null> {
  const normalizedUrl = normalizeRemoteAssetUrl(url);

  if (!normalizedUrl) {
    return null;
  }

  if (normalizedUrl.startsWith('data:')) {
    return normalizedUrl;
  }

  try {
    const blob = await fetchCachedRemoteAssetBlob(normalizedUrl, options);
    const dataUri = options?.grayscale
      ? await convertBlobToGrayscaleDataUri(blob)
      : await convertBlobToDataUri(blob);

    return dataUri ?? normalizedUrl;
  } catch {
    return normalizedUrl;
  }
}
