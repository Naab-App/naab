export type HttpStatusCode = 400 | 401 | 403 | 404 | 409 | 429 | 500;

export interface EndpointErrorConfig {
  [statusCode: number]: string;
}

export interface ApiErrorConfig {
  defaults: Record<HttpStatusCode, string>;
  endpoints: Record<string, EndpointErrorConfig>;
}
