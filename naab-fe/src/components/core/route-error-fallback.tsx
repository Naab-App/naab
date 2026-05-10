import { useEffect } from 'react';
import { useRouter } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { ErrorFallbackScreen } from '@/components/core/error-fallback-screen';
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
    void router.invalidate();
  };

  return (
    <ErrorFallbackScreen
      title={t('errors.route.title')}
      description={t('errors.route.description')}
      error={props.error}
      retryLabel={t('errors.route.retry')}
      onRetry={handleRetry}
    />
  );
}
