/**
 * API Error Types
 * TypeScript interfaces for the error handling configuration
 */
/** Standard HTTP status codes that the API returns for errors */
export type HttpStatusCode = 400 | 401 | 403 | 404 | 409 | 410 | 429 | 500;
/** Error configuration for a specific endpoint */
export interface EndpointErrorConfig {
  [statusCode: number]: string; // Translation key
}
/** Complete API error configuration structure */
export interface ApiErrorConfig {
  /** Default fallback translations for each status code */
  defaults: Record<HttpStatusCode, string>;
  /** Endpoint-specific error translation overrides */
  endpoints: Record<string, EndpointErrorConfig>;
}
/** Extended Error interface with HTTP details */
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
/** Options for the handleApiError function */
export interface HandleApiErrorOptions {
  /** The API endpoint that failed (used for contextual error messages) */
  endpoint?: string;
  /** Custom fallback message if no translation is found */
  fallbackMessage?: string;
  /** If true, don't show a toast notification */
  silent?: boolean;
}
