import type { MetricAttributes } from '@/@types/core/integrations/sentry/metrics';
import { getSentrySdk } from '@/integrations/sentry/facade';
import { isSentryEnabled } from '@/integrations/sentry/sentry-env';

export function incrementCounter(
  name: string,
  value?: number,
  attributes?: MetricAttributes
): void {
  if (!isSentryEnabled()) {
    return;
  }

  const Sentry = getSentrySdk();
  if (!Sentry) {
    return;
  }

  Sentry.metrics.count(name, value ?? 1, { attributes });
}

export function setGauge(
  name: string,
  value: number,
  attributes?: MetricAttributes
): void {
  if (!isSentryEnabled()) {
    return;
  }

  const Sentry = getSentrySdk();
  if (!Sentry) {
    return;
  }

  Sentry.metrics.gauge(name, value, { attributes });
}

export function recordDistribution(
  name: string,
  value: number,
  unit?: string,
  attributes?: MetricAttributes
): void {
  if (!isSentryEnabled()) {
    return;
  }

  const Sentry = getSentrySdk();
  if (!Sentry) {
    return;
  }

  Sentry.metrics.distribution(name, value, { unit, attributes });
}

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

export function trackUserInteraction(
  action: string,
  target: string,
  attributes?: MetricAttributes
): void {
  if (!isSentryEnabled()) {
    return;
  }

  const Sentry = getSentrySdk();
  if (!Sentry) {
    return;
  }

  Sentry.metrics.count('user.interaction', 1, {
    attributes: {
      action,
      target,
      ...attributes
    }
  });
}

export function trackFormSubmission(
  formName: string,
  success: boolean,
  durationMs?: number
): void {
  if (!isSentryEnabled()) {
    return;
  }

  const Sentry = getSentrySdk();
  if (!Sentry) {
    return;
  }

  const outcome = success ? 'success' : 'failure';

  Sentry.metrics.count('form.submission', 1, {
    attributes: {
      form: formName,
      outcome
    }
  });

  if (durationMs !== undefined) {
    Sentry.metrics.distribution('form.submission.duration', durationMs, {
      unit: 'millisecond',
      attributes: {
        form: formName,
        outcome
      }
    });
  }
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

export function trackComponentRender(
  componentName: string,
  durationMs: number
): void {
  if (!isSentryEnabled()) {
    return;
  }

  const Sentry = getSentrySdk();
  if (!Sentry) {
    return;
  }

  Sentry.metrics.distribution('component.render', durationMs, {
    unit: 'millisecond',
    attributes: {
      component: componentName
    }
  });
}

export async function withTiming<T>(
  metricName: string,
  fn: () => Promise<T>,
  attributes?: MetricAttributes
): Promise<T> {
  if (!isSentryEnabled()) {
    return fn();
  }

  const Sentry = getSentrySdk();
  if (!Sentry) {
    return fn();
  }

  const start = performance.now();
  try {
    return await fn();
  } finally {
    const duration = performance.now() - start;
    Sentry.metrics.distribution(metricName, duration, {
      unit: 'millisecond',
      attributes
    });
  }
}
