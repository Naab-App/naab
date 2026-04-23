import type { LogAttributes } from '@/@types/core/integrations/sentry/logger';
import { getSentrySdk } from '@/integrations/sentry/facade';
import { isSentryEnabled } from '@/integrations/sentry/sentry-env';

export function logInfo(message: string, attributes?: LogAttributes): void {
  if (!isSentryEnabled()) {
    return;
  }

  const Sentry = getSentrySdk();
  if (!Sentry) {
    return;
  }

  Sentry.logger.info(message, attributes);
}

export function logWarn(message: string, attributes?: LogAttributes): void {
  if (!isSentryEnabled()) {
    return;
  }

  const Sentry = getSentrySdk();
  if (!Sentry) {
    return;
  }

  Sentry.logger.warn(message, attributes);
}

export function logError(message: string, attributes?: LogAttributes): void {
  if (!isSentryEnabled()) {
    return;
  }

  const Sentry = getSentrySdk();
  if (!Sentry) {
    return;
  }

  Sentry.logger.error(message, attributes);
}

export function logApiRequest(
  method: string,
  endpoint: string,
  status: number,
  durationMs: number
): void {
  if (!isSentryEnabled()) {
    return;
  }

  const level =
    status === 0
      ? 'warn'
      : status >= 500
        ? 'error'
        : status >= 400
          ? 'warn'
          : 'info';
  const logFn =
    level === 'error' ? logError : level === 'warn' ? logWarn : logInfo;

  logFn(`API ${method} ${endpoint} responded ${status}`, {
    method,
    endpoint,
    status,
    duration_ms: durationMs
  });
}

export function logNavigation(
  from: string,
  to: string,
  durationMs?: number
): void {
  logInfo(`Navigation: ${from} → ${to}`, {
    from_route: from,
    to_route: to,
    ...(durationMs !== undefined ? { duration_ms: durationMs } : {})
  });
}
