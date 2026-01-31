export type HttpStatusCode = 400 | 401 | 403 | 404 | 409 | 410 | 429 | 500;

export interface EndpointErrorConfig {
  [statusCode: number]: string;
}

export interface ApiErrorConfig {
  defaults: Record<HttpStatusCode, string>;

  endpoints: Record<string, EndpointErrorConfig>;
}

export interface HttpError extends Error {
  response?: {
    status: number;
    statusText: string;
    data: string;
  };
  status?: number;
  code?: string;
  endpoint?: string;
}

export interface HandleApiErrorOptions {
  endpoint?: string;

  fallbackMessage?: string;

  silent?: boolean;
}
