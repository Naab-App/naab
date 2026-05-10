import { useTranslation } from 'react-i18next';
import { ErrorFallbackScreen } from '@/components/core/error-fallback-screen';

interface AppErrorFallbackProps {
  error: unknown;
  resetError: () => void;
}

export function AppErrorFallback(props: AppErrorFallbackProps) {
  const { t } = useTranslation();

  return (
    <ErrorFallbackScreen
      title={t('errors.route.title')}
      description={t('errors.route.description')}
      error={props.error}
      retryLabel={t('errors.route.retry')}
      onRetry={props.resetError}
    />
  );
}
