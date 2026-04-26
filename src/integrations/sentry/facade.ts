import type { SentryModule } from '@/@types/core/integrations/sentry/facade';
import { isSentryEnabled } from '@/integrations/sentry/sentry-env';
import type { Breadcrumb } from '@sentry/react';

let sdk: SentryModule | null = null;

export function bindSentrySdk(sentry: SentryModule): void {
  sdk = sentry;
}

export function getSentrySdk(): SentryModule | null {
  return sdk;
}

export function addSentryBreadcrumb(breadcrumb: Breadcrumb): void {
  if (!isSentryEnabled() || !sdk) {
    return;
  }

  sdk.addBreadcrumb(breadcrumb);
}

export function captureException(
  error: unknown,
  context?: Record<string, unknown>
): string | undefined {
  if (!isSentryEnabled() || !sdk) {
    return;
  }

  return sdk.captureException(error, {
    extra: context
  });
}
