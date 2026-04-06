import { isSentryEnabled } from '@/integrations/sentry/sentry-env';
import type { Breadcrumb, SeverityLevel } from '@sentry/react';

type SentryModule = typeof import('@sentry/react');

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
): void {
  if (!isSentryEnabled() || !sdk) {
    return;
  }

  sdk.captureException(error, {
    extra: context
  });
}

export function captureMessage(
  message: string,
  level: SeverityLevel = 'info'
): void {
  if (!isSentryEnabled() || !sdk) {
    return;
  }

  sdk.captureMessage(message, level);
}

export function setSentryUser(user: {
  id: string;
  email?: string;
  clinicId?: string;
  role?: string;
}): void {
  if (!isSentryEnabled() || !sdk) {
    return;
  }

  sdk.setUser({
    id: user.id,
    email: user.email
  });

  if (user.clinicId) {
    sdk.setTag('clinic_id', user.clinicId);
  }

  if (user.role) {
    sdk.setTag('user_role', user.role);
  }
}

export function clearSentryUser(): void {
  if (!isSentryEnabled() || !sdk) {
    return;
  }

  sdk.setUser(null);
}

export function setSentryTag(key: string, value: string): void {
  if (!isSentryEnabled() || !sdk) {
    return;
  }

  sdk.setTag(key, value);
}
