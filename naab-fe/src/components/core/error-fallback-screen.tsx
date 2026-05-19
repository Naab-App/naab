import { ToothIcon } from '@phosphor-icons/react';
import { ErrorMessageBlock } from '@/components/core/error-message-block';
import { Button } from '@/components/ui/button';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';

interface ErrorFallbackScreenProps {
  description: string;
  error?: unknown;
  onRetry: () => void;
  retryLabel: string;
  title: string;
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

export function ErrorFallbackScreen(props: ErrorFallbackScreenProps) {
  const errorMessage = getErrorMessage(props.error);

  return (
    <div className="flex min-h-screen items-center w-full justify-center bg-background-base p-6">
      <Empty className="w-full max-w-xl gap-6">
        <EmptyMedia variant="icon">
          <ToothIcon
            weight="duotone"
            className="size-5 text-secondary-foreground"
          />
        </EmptyMedia>
        <EmptyHeader>
          <EmptyTitle>{props.title}</EmptyTitle>
          <EmptyDescription>{props.description}</EmptyDescription>
          {errorMessage ? (
            <ErrorMessageBlock
              message={errorMessage}
              className="mt-3 self-stretch rounded-md"
              contentClassName="text-text-tertiary"
            />
          ) : null}
        </EmptyHeader>
        <div className="flex w-full max-w-sm">
          <Button variant="primary" layout="grow" onClick={props.onRetry}>
            {props.retryLabel}
          </Button>
        </div>
      </Empty>
    </div>
  );
}
