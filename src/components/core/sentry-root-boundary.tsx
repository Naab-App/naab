import type { ReactNode } from 'react';
import * as Sentry from '@sentry/react';
import { SentryErrorFallback } from '@/components/core/sentry-error-fallback';

interface SentryRootBoundaryProps {
  children: ReactNode;
}
export function SentryRootBoundary(props: SentryRootBoundaryProps) {
  return (
    <Sentry.ErrorBoundary fallback={SentryErrorFallback} showDialog>
      {' '}
      {props.children}{' '}
    </Sentry.ErrorBoundary>
  );
}
