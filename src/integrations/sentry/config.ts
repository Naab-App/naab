import * as Sentry from '@sentry/react';

const SENTRY_DSN = import.meta.env.VITE_SENTRY_DSN;
const SENTRY_ENVIRONMENT =
  import.meta.env.VITE_SENTRY_ENVIRONMENT || 'development';
const BUILD_HASH = import.meta.env.VITE_BUILD_HASH || 'dev';
const IS_PRODUCTION = import.meta.env.PROD;

function shouldEnableSentry(): boolean {
  return typeof SENTRY_DSN === 'string' && SENTRY_DSN.trim().length > 0;
}

export function initSentry(): void {
  if (!shouldEnableSentry()) {
    return;
  }

  Sentry.init({
    dsn: SENTRY_DSN,
    environment: SENTRY_ENVIRONMENT,
    release: `naab-fe@${BUILD_HASH}`,
    enabled: shouldEnableSentry(),

    enableLogs: true,

    integrations: [
      Sentry.browserTracingIntegration(),
      Sentry.replayIntegration({
        maskAllText: true,
        blockAllMedia: true
      }),
      Sentry.consoleLoggingIntegration({
        levels: IS_PRODUCTION
          ? ['warn', 'error']
          : ['log', 'warn', 'error', 'info']
      })
    ],

    tracesSampleRate: IS_PRODUCTION ? 0.2 : 1.0,
    replaysSessionSampleRate: IS_PRODUCTION ? 0.1 : 0,
    replaysOnErrorSampleRate: 1.0,
    tracePropagationTargets: ['localhost', /^https?:\/\/.*\.naab\.app/],

    beforeSend(event) {
      if (event.exception?.values) {
        const firstException = event.exception.values[0];
        const message = firstException?.value ?? '';

        if (
          message.includes('Request aborted during logout') ||
          message.includes('Request blocked: rate limit active') ||
          message.includes('ResizeObserver loop')
        ) {
          return null;
        }
      }

      return event;
    },

    beforeSendLog(log) {
      if (log.level === 'trace') {
        return null;
      }

      return log;
    },

    ignoreErrors: [
      'AbortError',
      'ResizeObserver loop',
      'ResizeObserver loop limit exceeded',
      'ResizeObserver loop completed with undelivered notifications',
      'Non-Error promise rejection captured',
      'Failed to fetch dynamically imported module',
      'Importing a module script failed',
      'error loading dynamically imported module',
      'Load failed'
    ],

    denyUrls: [
      /extensions\//i,
      /^chrome:\/\//i,
      /^chrome-extension:\/\//i,
      /^moz-extension:\/\//i
    ]
  });
}

export function setSentryUser(user: {
  id: string;
  email?: string;
  clinicId?: string;
  role?: string;
}): void {
  if (!shouldEnableSentry()) return;

  Sentry.setUser({
    id: user.id,
    email: user.email
  });

  if (user.clinicId) {
    Sentry.setTag('clinic_id', user.clinicId);
  }

  if (user.role) {
    Sentry.setTag('user_role', user.role);
  }
}

export function clearSentryUser(): void {
  if (!shouldEnableSentry()) return;

  Sentry.setUser(null);
}

export function setSentryTag(key: string, value: string): void {
  if (!shouldEnableSentry()) return;

  Sentry.setTag(key, value);
}

export function addSentryBreadcrumb(breadcrumb: Sentry.Breadcrumb): void {
  if (!shouldEnableSentry()) return;

  Sentry.addBreadcrumb(breadcrumb);
}

export function captureException(
  error: unknown,
  context?: Record<string, unknown>
): void {
  if (!shouldEnableSentry()) return;

  Sentry.captureException(error, {
    extra: context
  });
}

export function captureMessage(
  message: string,
  level: Sentry.SeverityLevel = 'info'
): void {
  if (!shouldEnableSentry()) return;

  Sentry.captureMessage(message, level);
}

export { Sentry };
