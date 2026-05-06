import type { Id } from '../_generated/dataModel';
import { AppError, ERROR_CODES } from '../lib/errors';

export const ALLOWED_IMAGE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif'
] as const;

export const IMAGE_SIZES = {
  thumbnail: { width: 200, height: 200 },
  small: { width: 400, height: 400 },
  medium: { width: 800, height: 800 },
  large: { width: 1200, height: 1200 }
} as const;

export const MAX_FILE_SIZE = 10 * 1024 * 1024;
export const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

interface StorageCtx {
  db: {
    system: {
      get: (
        tableName: '_storage',
        storageId: Id<'_storage'>
      ) => Promise<{ contentType?: string | null; size?: number | null } | null>;
    };
  };
  storage: {
    delete: (storageId: Id<'_storage'>) => Promise<void>;
    getUrl: (storageId: Id<'_storage'>) => Promise<string | null>;
  };
}

export function normaliseImageContentType(value: string | null): string | null {
  const contentType = value?.split(';')[0]?.trim().toLowerCase() ?? null;

  return contentType &&
    ALLOWED_IMAGE_TYPES.includes(
      contentType as (typeof ALLOWED_IMAGE_TYPES)[number]
    )
    ? contentType
    : null;
}

export async function safeDeleteStorage(
  ctx: { storage: { delete: (storageId: Id<'_storage'>) => Promise<void> } },
  storageId: Id<'_storage'> | undefined | null
): Promise<void> {
  if (!storageId) {
    return;
  }

  try {
    await ctx.storage.delete(storageId);
  } catch {
    void 0;
  }
}

export function assertImageContentType(contentType: string | null): void {
  if (contentType && !normaliseImageContentType(contentType)) {
    throw new AppError(ERROR_CODES.INVALID_FILE_TYPE);
  }
}

export function assertFileSize(size: number, limit: number): void {
  if (size > limit) {
    throw new AppError(ERROR_CODES.FILE_TOO_LARGE);
  }
}

async function getStoredFileMetadata(
  ctx: StorageCtx,
  storageId: Id<'_storage'>
): Promise<{ contentType: string | null; size: number }> {
  const metadata = await ctx.db.system.get('_storage', storageId);
  if (!metadata) {
    throw new AppError(ERROR_CODES.INTERNAL);
  }

  return {
    contentType: metadata.contentType ?? null,
    size: metadata.size ?? 0
  };
}

async function getStoredFileUrl(
  ctx: StorageCtx,
  storageId: Id<'_storage'>
): Promise<string> {
  const url = await ctx.storage.getUrl(storageId);
  if (!url) {
    throw new AppError(ERROR_CODES.INTERNAL);
  }

  return url;
}

export async function validateStoredImage(
  ctx: StorageCtx,
  storageId: Id<'_storage'>
): Promise<{ contentType: string; size: number; url: string }> {
  try {
    const metadata = await getStoredFileMetadata(ctx, storageId);
    assertImageContentType(metadata.contentType);
    assertFileSize(metadata.size, MAX_IMAGE_SIZE);

    return {
      contentType: metadata.contentType!,
      size: metadata.size,
      url: await getStoredFileUrl(ctx, storageId)
    };
  } catch (error) {
    if (error instanceof AppError) {
      await safeDeleteStorage(ctx, storageId);
    }
    throw error;
  }
}
