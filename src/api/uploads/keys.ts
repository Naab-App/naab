export const uploadsKeys = {
  all: ['uploads'] as const,
  config: () => [...uploadsKeys.all, 'config'] as const,
  presigned: ['uploads', 'presigned'] as const,
  delete: ['uploads', 'delete'] as const
};
