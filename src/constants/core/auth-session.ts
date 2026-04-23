export const SESSION_SYNC_MAX_ATTEMPTS = 10;
export const SESSION_SYNC_RETRY_DELAY_MS = 200;
export const LEGACY_AUTH_SESSION_QUERY_KEY = ['auth', 'session'] as const;
export const CONVEX_AUTH_SESSION_QUERY_KEY = [
  'convex-auth',
  'session'
] as const;
