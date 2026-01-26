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
