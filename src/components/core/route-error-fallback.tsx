import { useEffect } from 'react';
import { ArrowClockwiseIcon, ToothIcon } from '@phosphor-icons/react';
import { useRouter } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { ErrorMessageBlock } from '@/components/core/error-message-block';
import { Button } from '@/components/ui/button';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import {
  isBlockingConnectionIssue,
  useConnectionIssue
} from '@/hooks/core/online-status';

interface RouteErrorFallbackProps {
  error?: Error;
}

export function RouteErrorFallback(props: RouteErrorFallbackProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const connectionIssue = useConnectionIssue();

  const isLogoutAbort =
    props.error?.name === 'AbortError' &&
    props.error.message.includes('during logout');

  const isConnectionOverlayActive = isBlockingConnectionIssue(connectionIssue);

  useEffect(() => {
    if (!isLogoutAbort) {
      return;
    }

    void router.navigate({ to: '/sign-in', replace: true });
  }, [isLogoutAbort, router]);

  if (isLogoutAbort || isConnectionOverlayActive) {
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
          {props.error && (
            <ErrorMessageBlock
              message={props.error.message}
              className="mt-3 self-stretch rounded-md"
              contentClassName="text-text-tertiary"
            />
          )}
        </EmptyHeader>
        <Button variant="outline" onClick={handleRetry}>
          <ArrowClockwiseIcon className="size-4" weight="regular" />
          {t('errors.route.retry')}
        </Button>
      </Empty>
    </div>
  );
}
