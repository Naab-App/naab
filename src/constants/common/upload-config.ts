export const UPLOAD_CONFIG = {
  MAX_FILE_SIZE: 10 * 1024 * 1024,
  MAX_IMAGE_SIZE: 5 * 1024 * 1024,
  ALLOWED_IMAGE_TYPES: [
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif'
  ],
  IMAGE_SIZES: {
    thumbnail: { width: 150, height: 150 },
    small: { width: 300, height: 300 },
    medium: { width: 600, height: 600 },
    large: { width: 1200, height: 1200 }
  }
} as const;

export type ImageSize = keyof typeof UPLOAD_CONFIG.IMAGE_SIZES;
export type AllowedImageType = (typeof UPLOAD_CONFIG.ALLOWED_IMAGE_TYPES)[number];
