export interface ApiRequestError extends Error {
  status?: number;
  code?: string;
  endpoint?: string;
}

export function ensureData<T>(data: T | undefined, endpoint: string): T {
  if (data === undefined) {
    const error = new Error(
      `No data returned from ${endpoint}`
    ) as ApiRequestError;
    error.endpoint = endpoint;
    error.code = 'NO_DATA';
    throw error;
  }
  return data;
}

export interface PaginatedResponseMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface PaginatedResponse<TItem> {
  data: TItem[];
  meta: PaginatedResponseMeta;
}

export function createEmptyPaginatedResponse<TItem>(options?: {
  page?: number;
  limit?: number;
}): PaginatedResponse<TItem> {
  return {
    data: [],
    meta: {
      total: 0,
      page: options?.page ?? 1,
      limit: options?.limit ?? 100,
      totalPages: 1,
      hasNextPage: false,
      hasPrevPage: false
    }
  };
}
