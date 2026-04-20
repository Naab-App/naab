import { useEffect } from 'react';
import { captureException } from '@/integrations/sentry/facade';
import { getTextDirection } from '@/lib/text-direction';
import { ArrowClockwiseIcon, ToothIcon } from '@phosphor-icons/react';
import { useRouter } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { ErrorMessageActions } from '@/components/core/error-message-actions';
import { Button } from '@/components/ui/button';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import { useConnectionStore } from '@/stores/connection';

interface HttpError extends Error {
  status?: number;
}

interface RouteErrorFallbackProps {
  error?: Error;
}

function isRateLimitError(error?: Error): boolean {
  if ((error as HttpError)?.status === 429) return true;
  if (error?.name === 'AbortError' && error.message.includes('rate limit'))
    return true;

  return false;
}

function RouteErrorMessage(props: { message: string }) {
  return (
    <div
      dir={getTextDirection(props.message)}
      className="relative mt-3 w-full min-w-0 self-stretch rounded-md bg-background-surface p-3 pe-20"
    >
      <ErrorMessageActions message={props.message} />
      <p className="m-0 text-start font-mono text-xs text-text-tertiary whitespace-pre-wrap wrap-break-word">
        {props.message}
      </p>
    </div>
  );
}

export function RouteErrorFallback(props: RouteErrorFallbackProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const connectionIssue = useConnectionStore((state) => state.issue);

  const isLogoutAbort =
    props.error?.name === 'AbortError' &&
    props.error.message.includes('during logout');

  const isConnectionOverlayActive =
    connectionIssue === 'backend-down' || connectionIssue === 'offline';

  useEffect(() => {
    if (!isLogoutAbort) {
      return;
    }

    void router.navigate({ to: '/sign-in', replace: true });
  }, [isLogoutAbort, router]);

  useEffect(() => {
    if (
      props.error &&
      !isLogoutAbort &&
      !isConnectionOverlayActive &&
      !isRateLimitError(props.error)
    ) {
      captureException(props.error, { source: 'route_error_fallback' });
    }
  }, [props.error, isLogoutAbort, isConnectionOverlayActive]);

  if (
    isLogoutAbort ||
    isConnectionOverlayActive ||
    isRateLimitError(props.error)
  ) {
    return null;
  }

  const handleRetry = () => {
    router.invalidate();
  };

  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <Empty>
        <EmptyMedia variant="icon">
          <ToothIcon
            weight="duotone"
            className="size-5 text-secondary-foreground"
          />
        </EmptyMedia>
        <EmptyHeader>
          <EmptyTitle>{t('errors.route.title')}</EmptyTitle>
          <EmptyDescription>{t('errors.route.description')}</EmptyDescription>
          {props.error && <RouteErrorMessage message={props.error.message} />}
        </EmptyHeader>
        <Button variant="outline" onClick={handleRetry}>
          <ArrowClockwiseIcon className="size-4" weight="regular" />
          {t('errors.route.retry')}
        </Button>
      </Empty>
    </div>
  );
}
