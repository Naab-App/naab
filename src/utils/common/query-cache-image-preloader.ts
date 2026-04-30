import type { QueryClient } from '@tanstack/react-query';
import { prefetchImageSrcs } from '@/hooks/common/cached-image-src';
import { scheduleAfterFirstPaint } from '@/utils/common/schedule-after-first-paint';

interface QueryCacheImagePreloaderOptions {
  concurrency?: number;
  idleTimeoutMs?: number;
  maxImages?: number;
}

const DEFAULT_MAX_IMAGES = 1000;
const imageExtensionPattern =
  /\.(?:avif|bmp|gif|jpe?g|png|svg|webp)(?:[?#]|$)/i;
const imageFieldNames = new Set([
  'avatar',
  'image',
  'imageurl',
  'logo',
  'logourl',
  'photo',
  'photourl',
  'picture',
  'picturepath',
  'src',
  'thumbnail',
  'thumbnailurl'
]);
const imageFieldParts = [
  'avatar',
  'image',
  'logo',
  'photo',
  'picture',
  'thumbnail'
];

function normalizeFieldKey(key: string): string {
  return key.replace(/[-_]/g, '').toLowerCase();
}

function isIdentifierField(key: string): boolean {
  const normalizedKey = normalizeFieldKey(key);

  return (
    normalizedKey === 'storageid' ||
    normalizedKey.endsWith('storageid') ||
    normalizedKey.endsWith('key') ||
    (normalizedKey.endsWith('id') && !normalizedKey.endsWith('url'))
  );
}

function hasImageContentType(parent: Record<string, unknown>): boolean {
  const contentType = parent.contentType;

  return typeof contentType === 'string' && contentType.startsWith('image/');
}

function isLoadableImageSrc(value: string): boolean {
  const trimmedValue = value.trim();

  if (!trimmedValue || trimmedValue.length > 4096) {
    return false;
  }

  return (
    trimmedValue.startsWith('data:image/') ||
    /^https?:\/\//i.test(trimmedValue) ||
    /^(?:\/|\.\.?\/)/.test(trimmedValue) ||
    imageExtensionPattern.test(trimmedValue)
  );
}

function shouldCollectImageField(
  key: string,
  value: string,
  parent: Record<string, unknown>
): boolean {
  if (!isLoadableImageSrc(value)) {
    return false;
  }

  const normalizedKey = normalizeFieldKey(key);

  if (normalizedKey === 'url') {
    return hasImageContentType(parent) || imageExtensionPattern.test(value);
  }

  if (isIdentifierField(key)) {
    return false;
  }

  return (
    imageFieldNames.has(normalizedKey) ||
    imageFieldParts.some((part) => normalizedKey.includes(part))
  );
}

function collectImageSrcsFromValue(
  value: unknown,
  srcs: Set<string>,
  seen: WeakSet<object>,
  maxImages: number,
  depth = 0
): void {
  if (srcs.size >= maxImages || depth > 10 || !value) {
    return;
  }

  if (Array.isArray(value)) {
    for (const item of value) {
      collectImageSrcsFromValue(item, srcs, seen, maxImages, depth + 1);
      if (srcs.size >= maxImages) {
        return;
      }
    }

    return;
  }

  if (typeof value !== 'object') {
    return;
  }

  if (value instanceof Date || seen.has(value)) {
    return;
  }

  seen.add(value);

  const parent = value as Record<string, unknown>;

  for (const [key, childValue] of Object.entries(parent)) {
    if (
      typeof childValue === 'string' &&
      shouldCollectImageField(key, childValue, parent)
    ) {
      srcs.add(childValue);
      if (srcs.size >= maxImages) {
        return;
      }
    } else {
      collectImageSrcsFromValue(childValue, srcs, seen, maxImages, depth + 1);
    }
  }
}

export function collectImageSrcsFromQueryData(
  data: unknown,
  options?: Pick<QueryCacheImagePreloaderOptions, 'maxImages'>
): string[] {
  const srcs = new Set<string>();

  collectImageSrcsFromValue(
    data,
    srcs,
    new WeakSet<object>(),
    options?.maxImages ?? DEFAULT_MAX_IMAGES
  );

  return Array.from(srcs);
}

export async function prefetchImagesFromQueryClient(
  queryClient: QueryClient,
  options?: QueryCacheImagePreloaderOptions
): Promise<void> {
  const srcs = new Set<string>();
  const maxImages = options?.maxImages ?? DEFAULT_MAX_IMAGES;

  for (const query of queryClient.getQueryCache().findAll()) {
    collectImageSrcsFromValue(
      query.state.data,
      srcs,
      new WeakSet<object>(),
      maxImages
    );

    if (srcs.size >= maxImages) {
      break;
    }
  }

  await prefetchImageSrcs(srcs, { concurrency: options?.concurrency });
}

export function startQueryCacheImagePreloader(
  queryClient: QueryClient,
  options?: QueryCacheImagePreloaderOptions
): () => void {
  let isDisposed = false;
  let isScanScheduled = false;
  let cancelScheduledScan: (() => void) | null = null;

  const scheduleScan = () => {
    if (isDisposed || isScanScheduled) {
      return;
    }

    isScanScheduled = true;
    cancelScheduledScan = scheduleAfterFirstPaint(() => {
      isScanScheduled = false;
      cancelScheduledScan = null;

      if (!isDisposed) {
        void prefetchImagesFromQueryClient(queryClient, options).catch(
          () => undefined
        );
      }
    }, options?.idleTimeoutMs ?? 3000);
  };

  scheduleScan();

  const unsubscribe = queryClient.getQueryCache().subscribe(scheduleScan);

  return () => {
    isDisposed = true;
    unsubscribe();
    cancelScheduledScan?.();
  };
}
