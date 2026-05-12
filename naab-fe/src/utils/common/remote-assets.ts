import type {
  FetchCachedImageDataUriOptions,
  RemoteAssetClientOptions
} from '@/@types/common/utils/remote-assets';

const remoteAssetBlobCache = new Map<string, Promise<Blob> | Blob>();
const remoteAssetDataUriCache = new Map<
  string,
  Promise<string | null> | string | null
>();

function isDataOrBlobUrl(url: string): boolean {
  return url.startsWith('data:') || url.startsWith('blob:');
}

function isHttpUrl(url: string): boolean {
  return /^https?:\/\//.test(url);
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
    return new URL(
      trimmedUrl,
      typeof window === 'undefined' ? undefined : window.location.origin
    ).toString();
  } catch {
    return trimmedUrl;
  }
}

export function shouldUseRemoteAssetQuery(
  url: string | null | undefined
): boolean {
  return !!url && isHttpUrl(normalizeRemoteAssetUrl(url));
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

export async function fetchCachedRemoteAssetBlob(
  url: string,
  _options?: RemoteAssetClientOptions
): Promise<Blob> {
  const normalizedUrl = normalizeRemoteAssetUrl(url);

  if (isDataOrBlobUrl(normalizedUrl)) {
    const response = await fetch(normalizedUrl);

    return response.blob();
  }

  if (!shouldUseRemoteAssetQuery(normalizedUrl)) {
    throw new Error('Remote asset query requires an HTTP(S) URL');
  }

  const cached = remoteAssetBlobCache.get(normalizedUrl);
  if (cached) {
    return cached;
  }

  const promise = fetchRemoteAssetBlobFn(normalizedUrl)
    .then((blob) => {
      remoteAssetBlobCache.set(normalizedUrl, blob);

      return blob;
    })
    .catch((error) => {
      remoteAssetBlobCache.delete(normalizedUrl);

      throw error;
    });
  remoteAssetBlobCache.set(normalizedUrl, promise);

  return promise;
}

export async function prefetchCachedRemoteAsset(
  url: string,
  options?: RemoteAssetClientOptions
): Promise<void> {
  if (shouldUseRemoteAssetQuery(url)) {
    await fetchCachedRemoteAssetBlob(url, options);
  }
}

export function isRemoteAssetCached(
  url: string | null | undefined,
  _options?: RemoteAssetClientOptions
): boolean {
  return (
    !!url &&
    (!shouldUseRemoteAssetQuery(url) ||
      remoteAssetBlobCache.has(normalizeRemoteAssetUrl(url)))
  );
}

export function invalidateCachedRemoteAsset(
  url: string,
  _options?: RemoteAssetClientOptions
): void {
  if (shouldUseRemoteAssetQuery(url)) {
    const normalizedUrl = normalizeRemoteAssetUrl(url);
    remoteAssetBlobCache.delete(normalizedUrl);
    for (const key of remoteAssetDataUriCache.keys()) {
      if (key.startsWith(`${normalizedUrl}|`)) {
        remoteAssetDataUriCache.delete(key);
      }
    }
  }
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

  const cacheKey = `${normalizedUrl}|grayscale:${options?.grayscale ? '1' : '0'}`;
  const cached = remoteAssetDataUriCache.get(cacheKey);
  if (cached !== undefined) {
    return cached;
  }

  const promise = (async () => {
    const blob = await fetchCachedRemoteAssetBlob(normalizedUrl, options);
    const dataUri = options?.grayscale
      ? await convertBlobToGrayscaleDataUri(blob)
      : await convertBlobToDataUri(blob);

    return dataUri ?? normalizedUrl;
  })()
    .then((dataUri) => {
      remoteAssetDataUriCache.set(cacheKey, dataUri);

      return dataUri;
    })
    .catch(() => {
      remoteAssetDataUriCache.set(cacheKey, normalizedUrl);

      return normalizedUrl;
    });

  remoteAssetDataUriCache.set(cacheKey, promise);

  return promise;
}

export function getCachedImageDataUri(
  url: string | null | undefined,
  options?: FetchCachedImageDataUriOptions
): string | null | undefined {
  if (!url) {
    return null;
  }

  const normalizedUrl = normalizeRemoteAssetUrl(url);
  if (!normalizedUrl) {
    return null;
  }

  if (normalizedUrl.startsWith('data:')) {
    return normalizedUrl;
  }

  const cacheKey = `${normalizedUrl}|grayscale:${options?.grayscale ? '1' : '0'}`;
  const cached = remoteAssetDataUriCache.get(cacheKey);

  return typeof cached === 'string' || cached === null ? cached : undefined;
}
