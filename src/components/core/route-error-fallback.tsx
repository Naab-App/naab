import { ArrowClockwiseIcon, WarningCircleIcon } from '@phosphor-icons/react';
import { useRouter } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';

interface RouteErrorFallbackProps {
  error?: Error;
}

export function RouteErrorFallback(props: RouteErrorFallbackProps) {
  const { t } = useTranslation();
  const router = useRouter();

  const handleRetry = () => {
    router.invalidate();
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[50vh] gap-4 p-6 text-center">
      <div className="flex items-center justify-center size-16 rounded-full bg-state-error/10">
        <WarningCircleIcon
          className="size-8 text-state-error"
          weight="regular"
        />
      </div>
      <div className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold text-text-primary">
          {t('errors.route.title')}
        </h2>
        <p className="text-sm text-text-secondary max-w-md">
          {t('errors.route.description')}
        </p>
        {props.error?.message && process.env.NODE_ENV === 'development' && (
          <p className="text-xs text-text-tertiary font-mono mt-2 p-2 bg-surface-secondary rounded">
            {props.error.message}
          </p>
        )}
      </div>
      <Button variant="outline" onClick={handleRetry}>
        <ArrowClockwiseIcon className="size-4" weight="regular" />
        {t('errors.route.retry')}
      </Button>
    </div>
  );
}
