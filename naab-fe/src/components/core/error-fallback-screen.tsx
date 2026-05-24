import { ToothIcon } from '@phosphor-icons/react';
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

interface RouteErrorFallbackScreenProps {
  error?: unknown;
  onRetry: () => void;
}

function readDisplayError(error: unknown): string | undefined {
  if (error instanceof Error) return error.message || undefined;
  if (typeof error === 'string') return error || undefined;
}

export function RouteErrorFallbackScreen(props: RouteErrorFallbackScreenProps) {
  const { t } = useTranslation();
  const errorMessage = readDisplayError(props.error);

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-background-base p-6">
      <Empty className="w-full max-w-xl gap-6">
        <EmptyMedia variant="icon">
          <ToothIcon weight="duotone" className="size-5 text-secondary-foreground" />
        </EmptyMedia>
        <EmptyHeader>
          <EmptyTitle>{t('errors.route.title')}</EmptyTitle>
          <EmptyDescription>{t('errors.route.description')}</EmptyDescription>
          {errorMessage && (
            <ErrorMessageBlock
              message={errorMessage}
              className="mt-3 self-stretch rounded-md"
              contentClassName="text-text-tertiary"
            />
          )}
        </EmptyHeader>
        <Button
          variant="primary"
          layout="grow"
          className="w-full max-w-sm"
          onClick={props.onRetry}
        >
          {t('errors.route.retry')}
        </Button>
      </Empty>
    </div>
  );
}
