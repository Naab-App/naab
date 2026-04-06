const SENTRY_DSN = import.meta.env.VITE_SENTRY_DSN;

export function isSentryEnabled(): boolean {
  return typeof SENTRY_DSN === 'string' && SENTRY_DSN.trim().length > 0;
}
