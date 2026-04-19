import { getSentrySdk } from '@/integrations/sentry/facade';
import { isSentryEnabled } from '@/integrations/sentry/sentry-env';

type MetricAttributes = Record<string, string | number | boolean>;

export function trackApiCall(
  method: string,
  endpoint: string,
  statusCode: number,
  durationMs: number
): void {
  if (!isSentryEnabled()) {
    return;
  }

  const Sentry = getSentrySdk();
  if (!Sentry) {
    return;
  }

  const normalizedEndpoint = endpoint
    .replace(/\/[0-9a-f-]{36}/g, '/:id')
    .replace(/\/\d+/g, '/:id');

  Sentry.metrics.count('api.request.count', 1, {
    attributes: {
      method,
      endpoint: normalizedEndpoint,
      status_code: statusCode
    }
  });

  Sentry.metrics.distribution('api.request.duration', durationMs, {
    unit: 'millisecond',
    attributes: {
      method,
      endpoint: normalizedEndpoint,
      status_code: statusCode
    }
  });

  if (statusCode >= 400) {
    Sentry.metrics.count('api.error.count', 1, {
      attributes: {
        method,
        endpoint: normalizedEndpoint,
        status_code: statusCode
      }
    });
  }
}

export function trackPageView(route: string): void {
  if (!isSentryEnabled()) {
    return;
  }

  const Sentry = getSentrySdk();
  if (!Sentry) {
    return;
  }

  Sentry.metrics.count('page.view', 1, {
    attributes: { route }
  });
}

export function trackQueryPerformance(
  queryKey: string,
  durationMs: number,
  status: 'success' | 'error'
): void {
  if (!isSentryEnabled()) {
    return;
  }

  const Sentry = getSentrySdk();
  if (!Sentry) {
    return;
  }

  Sentry.metrics.distribution('query.duration', durationMs, {
    unit: 'millisecond',
    attributes: {
      query_key: queryKey,
      status
    }
  });
}
