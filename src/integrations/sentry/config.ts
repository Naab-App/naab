import * as Sentry from '@sentry/react';
import type { AnyRouter } from '@tanstack/react-router';
import { bindSentrySdk } from '@/integrations/sentry/facade';
import { isSentryEnabled } from '@/integrations/sentry/sentry-env';

const SENTRY_DSN = import.meta.env.VITE_SENTRY_DSN;
const SENTRY_ENVIRONMENT =
  import.meta.env.VITE_SENTRY_ENVIRONMENT || 'development';
const BUILD_HASH = import.meta.env.VITE_BUILD_HASH || 'dev';
const IS_PRODUCTION = import.meta.env.PROD;

const BROWSER_TRACING_OPTIONS = {
  shouldCreateSpanForRequest(url: string): boolean {
    return !url.includes('/api/v1/health');
  },
  beforeStartSpan(context: { name: string }) {
    return {
      ...context,
      name: context.name
        .replace(/\/[0-9a-f-]{36}/gi, '/:id')
        .replace(/\/\d+/g, '/:id')
    };
  }
};

interface InitSentryProps {
  router: AnyRouter;
}

export function initSentry(props: InitSentryProps): void {
  if (!isSentryEnabled()) {
    return;
  }

  const tracingIntegration = Sentry.tanstackRouterBrowserTracingIntegration(
    props.router,
    BROWSER_TRACING_OPTIONS
  );

  Sentry.init({
    dsn: SENTRY_DSN,
    environment: SENTRY_ENVIRONMENT,
    release: `naab-fe@${BUILD_HASH}`,
    enabled: isSentryEnabled(),

    enableLogs: true,
    enableMetrics: true,

    integrations: [
      tracingIntegration,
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

  bindSentrySdk(Sentry);
}

export { Sentry };
