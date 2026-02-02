export const keys = {
  all: ['uploads'] as const,
  presigned: ['uploads', 'presigned'] as const,
  delete: ['uploads', 'delete'] as const
};

export const uploadsKeys = keys;
