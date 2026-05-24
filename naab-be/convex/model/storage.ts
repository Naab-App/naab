import {
  ALLOWED_IMAGE_TYPES,
  MAX_IMAGE_SIZE,
} from "@naab/shared/uploads";

export { MAX_IMAGE_SIZE };
import { AppError, ERROR_CODES } from "../lib/errors";

export function normaliseImageContentType(value: string | null): string | null {
  const contentType = value?.split(";")[0]?.trim().toLowerCase() ?? null;

  return contentType &&
    ALLOWED_IMAGE_TYPES.includes(
      contentType as (typeof ALLOWED_IMAGE_TYPES)[number],
    )
    ? contentType
    : null;
}

export function assertFileSize(size: number, limit: number): void {
  if (size > limit) {
    throw new AppError(ERROR_CODES.FILE_TOO_LARGE);
  }
}

export function validateImageHeadMetadata(
  contentType: string | undefined,
  contentLength: number | undefined,
): void {
  if (!normaliseImageContentType(contentType ?? null)) {
    throw new AppError(ERROR_CODES.INVALID_FILE_TYPE);
  }
  assertFileSize(contentLength ?? 0, MAX_IMAGE_SIZE);
}
