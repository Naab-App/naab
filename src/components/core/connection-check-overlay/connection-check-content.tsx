import { useState } from 'react';
import { api } from '@/api';
import { performFullLogout } from '@/lib/logout';
import { SignOutIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { BlockingOverlayCard } from '@/components/core/connection-check-overlay/blocking-overlay-card';
import { ConnectionCheckIcon } from '@/components/core/connection-check-overlay/connection-check-icon';
import { Button } from '@/components/ui/button';
import type { ConnectionIssue } from '@/stores/connection';

interface ConnectionCheckContentProps {
  issue: NonNullable<ConnectionIssue>;
}

export function ConnectionCheckContent(props: ConnectionCheckContentProps) {
  const { t } = useTranslation();
  const checkHealth = api.health.hooks.useCheckHealth();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const isOffline = props.issue === 'offline';
  const showSignOut = props.issue === 'rate-limited';
  const showTryAgain = !isOffline;
  const hasActions = showTryAgain || showSignOut;
  const translationKey =
    props.issue === 'offline'
      ? 'common.offline'
      : props.issue === 'rate-limited'
        ? 'common.rateLimited'
        : 'common.backendDown';

  const handleLogout = () => {
    if (isLoggingOut) {
      return;
    }

    setIsLoggingOut(true);
    void performFullLogout();
  };

  return (
    <BlockingOverlayCard>
      <div className="flex flex-col items-center px-8 py-10 text-center">
        <ConnectionCheckIcon {...props} />
        <h2 className="text-xl font-semibold text-text-primary">
          {t(`${translationKey}.title`)}
        </h2>
        <p className="mt-3 max-w-xs text-sm leading-relaxed text-text-secondary text-center">
          {t(`${translationKey}.description`)}
        </p>
        {hasActions && (
          <div className="mt-8 flex w-full flex-col gap-3 sm:flex-row">
            {showTryAgain && (
              <Button
                variant="primary"
                size="xl"
                layout="grow"
                className="text-md"
                onClick={() => checkHealth.mutate()}
                disabled={isLoggingOut}
                loading={checkHealth.isPending}
              >
                {t(`${translationKey}.tryAgain`)}
              </Button>
            )}
            {showSignOut && (
              <Button
                variant="outline"
                size="xl"
                layout="grow"
                className="text-md border-error/20 text-error hover:border-error/30 hover:bg-error/5"
                prefixIcon={SignOutIcon}
                prefixIconProps={{ weight: 'regular' }}
                onClick={handleLogout}
                disabled={checkHealth.isPending}
                loading={isLoggingOut}
              >
                {t('header.signOut')}
              </Button>
            )}
          </div>
        )}
      </div>
    </BlockingOverlayCard>
  );
}
