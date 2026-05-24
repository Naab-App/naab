import type { FetchCachedImageDataUriOptions } from '@/@types/common/utils/remote-assets';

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

function dataUriCacheKey(
  normalizedUrl: string,
  options?: FetchCachedImageDataUriOptions
): string {
  return `${normalizedUrl}|grayscale:${options?.grayscale ? '1' : '0'}`;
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

async function fetchRemoteAssetBlob(normalizedUrl: string): Promise<Blob> {
  let lastError: Error | null = null;

  for (const credentials of [undefined, 'include'] as const) {
    try {
      const response = await fetch(normalizedUrl, {
        cache: 'default',
        ...(credentials ? { credentials } : {})
      });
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

export async function fetchCachedRemoteAssetBlob(url: string): Promise<Blob> {
  const normalizedUrl = normalizeRemoteAssetUrl(url);

  if (isDataOrBlobUrl(normalizedUrl)) {
    const response = await fetch(normalizedUrl);

    return response.blob();
  }

  if (!isHttpUrl(normalizedUrl)) {
    throw new Error('Remote asset query requires an HTTP(S) URL');
  }

  const cached = remoteAssetBlobCache.get(normalizedUrl);
  if (cached) {
    return cached;
  }

  const promise = fetchRemoteAssetBlob(normalizedUrl)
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

function readBlobAsDataUri(blob: Blob): Promise<string | null> {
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
    return readBlobAsDataUri(blob);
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
      return readBlobAsDataUri(blob);
    }

    context.drawImage(image, 0, 0, width, height);

    const imageData = context.getImageData(0, 0, width, height);
    const { data } = imageData;

    for (let index = 0; index < data.length; index += 4) {
      const grayscale = Math.round(
        data[index] * 0.299 +
          data[index + 1] * 0.587 +
          data[index + 2] * 0.114
      );

      data[index] = grayscale;
      data[index + 1] = grayscale;
      data[index + 2] = grayscale;
    }

    context.putImageData(imageData, 0, 0);

    return canvas.toDataURL(blob.type || 'image/png');
  } catch {
    return readBlobAsDataUri(blob);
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

  const cacheKey = dataUriCacheKey(normalizedUrl, options);
  const cached = remoteAssetDataUriCache.get(cacheKey);
  if (cached !== undefined) {
    return cached;
  }

  const promise = fetchCachedRemoteAssetBlob(normalizedUrl)
    .then((blob) =>
      options?.grayscale
        ? convertBlobToGrayscaleDataUri(blob)
        : readBlobAsDataUri(blob)
    )
    .then((dataUri) => dataUri ?? normalizedUrl)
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

  const cached = remoteAssetDataUriCache.get(
    dataUriCacheKey(normalizedUrl, options)
  );

  return typeof cached === 'string' || cached === null ? cached : undefined;
}
