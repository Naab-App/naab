import { ErrorMessageActions } from '@/components/core/error-message-actions';
import { getTextDirection } from '@/lib/text-direction';
import { ArrowClockwiseIcon, WarningOctagonIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Empty, EmptyMedia } from '@/components/ui/empty';

interface SentryErrorFallbackProps {
  error: unknown;
  componentStack: string;
  eventId: string;
  resetError: () => void;
}

function getErrorMessage(error: unknown): string | undefined {
  if (error instanceof Error) {
    return error.message;
  }

  if (typeof error === 'string') {
    return error;
  }

  return undefined;
}

function SentryErrorCopyBlock(props: { message: string }) {
  return (
    <div
      dir={getTextDirection(props.message)}
      className="relative w-full min-w-0 rounded-2xl border border-border-default bg-background-surface p-3 pe-20 text-start font-mono text-xs leading-5 text-text-secondary whitespace-pre-wrap wrap-break-word"
    >
      <ErrorMessageActions message={props.message} />
      {props.message}
    </div>
  );
}

export function SentryErrorFallback(props: SentryErrorFallbackProps) {
  const { t } = useTranslation();

  const handleReload = () => {
    window.location.reload();
  };

  const errorMessage = getErrorMessage(props.error);

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background-base p-4 sm:p-6">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-48 bg-destructive/5 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-primary/5 blur-3xl"
      />
      <div className="relative w-full max-w-xl rounded-3xl border border-border-default bg-background-base px-5 py-8 shadow-lg shadow-black/5 sm:px-8">
        <Empty className="gap-6 p-0 md:py-0">
          <EmptyMedia variant="icon">
            <WarningOctagonIcon
              weight="duotone"
              className="size-5 text-destructive"
            />
          </EmptyMedia>
          <div className="flex max-w-md flex-col items-center gap-2 text-center">
            <h1 className="text-xl font-semibold text-text-primary md:text-2xl">
              {t('errors.route.title')}
            </h1>
            <p className="text-sm leading-relaxed text-text-secondary md:text-base">
              {t('errors.route.description')}
            </p>
          </div>
          {errorMessage && <SentryErrorCopyBlock message={errorMessage} />}
          <div className="flex w-full flex-col-reverse gap-3 sm:flex-row">
            <Button
              variant="outline"
              size="xl"
              layout="grow"
              onClick={handleReload}
              prefixIcon={ArrowClockwiseIcon}
            >
              {t('common.refresh')}
            </Button>
            <Button
              variant="primary"
              size="xl"
              layout="grow"
              onClick={props.resetError}
            >
              {t('errors.route.retry')}
            </Button>
          </div>
        </Empty>
      </div>
    </div>
  );
}
