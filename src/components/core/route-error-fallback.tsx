import { ArrowClockwiseIcon, ToothIcon } from '@phosphor-icons/react';
import { useRouter } from '@tanstack/react-router';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';

interface RouteErrorFallbackProps {
  error?: Error;
}

export function RouteErrorFallback(props: RouteErrorFallbackProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const isLogoutAbort =
    props.error?.name === 'AbortError' &&
    props.error.message.includes('during logout');

  useEffect(() => {
    if (!isLogoutAbort) {
      return;
    }

    void router.navigate({ to: '/sign-in', replace: true });
  }, [isLogoutAbort, router]);

  if (isLogoutAbort) {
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
            <p className="text-xs text-text-tertiary font-mono mt-3 p-2 bg-background-surface rounded-md">
              {props.error.message}
            </p>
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
