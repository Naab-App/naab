import * as Sentry from '@sentry/react';
import type { AnyRouter } from '@tanstack/react-router';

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

export { Sentry };
