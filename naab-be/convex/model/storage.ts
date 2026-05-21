import {
  ALLOWED_IMAGE_TYPES,
  MAX_FILE_SIZE,
  MAX_IMAGE_SIZE,
} from "@naab/shared/uploads";
import { AppError, ERROR_CODES } from "../lib/errors";

export { ALLOWED_IMAGE_TYPES, MAX_FILE_SIZE, MAX_IMAGE_SIZE };

export const IMAGE_SIZES = {
  thumbnail: { width: 200, height: 200 },
  small: { width: 400, height: 400 },
  medium: { width: 800, height: 800 },
  large: { width: 1200, height: 1200 },
} as const;

export function normaliseImageContentType(value: string | null): string | null {
  const contentType = value?.split(";")[0]?.trim().toLowerCase() ?? null;

  return contentType &&
    ALLOWED_IMAGE_TYPES.includes(
      contentType as (typeof ALLOWED_IMAGE_TYPES)[number],
    )
    ? contentType
    : null;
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

export function validateImageHeadMetadata(
  contentType: string | undefined,
  contentLength: number | undefined,
): { contentType: string; size: number } {
  const normalised = normaliseImageContentType(contentType ?? null);
  assertImageContentType(normalised);
  const size = contentLength ?? 0;
  assertFileSize(size, MAX_IMAGE_SIZE);

  return { contentType: normalised!, size };
}
