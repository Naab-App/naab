import * as Sentry from '@sentry/react';

type LogAttributes = Record<string, string | number | boolean>;

export function logTrace(message: string, attributes?: LogAttributes): void {
  Sentry.logger.trace(message, attributes);
}

export function logDebug(message: string, attributes?: LogAttributes): void {
  Sentry.logger.debug(message, attributes);
}

export function logInfo(message: string, attributes?: LogAttributes): void {
  Sentry.logger.info(message, attributes);
}

export function logWarn(message: string, attributes?: LogAttributes): void {
  Sentry.logger.warn(message, attributes);
}

export function logError(message: string, attributes?: LogAttributes): void {
  Sentry.logger.error(message, attributes);
}

export function logFatal(message: string, attributes?: LogAttributes): void {
  Sentry.logger.fatal(message, attributes);
}

export function logApiRequest(
  method: string,
  endpoint: string,
  status: number,
  durationMs: number
): void {
  const level = status >= 500 ? 'error' : status >= 400 ? 'warn' : 'info';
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

export function logUserAction(
  action: string,
  attributes?: LogAttributes
): void {
  logInfo(`User action: ${action}`, {
    action,
    ...attributes
  });
}

export function logAuthEvent(
  event: 'login' | 'logout' | 'session_expired' | 'token_refresh',
  attributes?: LogAttributes
): void {
  logInfo(`Auth: ${event}`, {
    auth_event: event,
    ...attributes
  });
}
