import { ArrowClockwiseIcon, WarningOctagonIcon } from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';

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

export function SentryErrorFallback(props: SentryErrorFallbackProps) {
  const handleReload = () => {
    window.location.reload();
  };

  const errorMessage = getErrorMessage(props.error);

  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <div className="flex flex-col items-center gap-4 text-center max-w-md">
        <div className="flex size-12 items-center justify-center rounded-full bg-destructive/10">
          <WarningOctagonIcon
            weight="duotone"
            className="size-6 text-destructive"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <h2 className="text-lg font-semibold text-foreground">
            Something went wrong
          </h2>
          <p className="text-sm text-muted-foreground">
            An unexpected error occurred. Our team has been notified and is
            working on a fix.
          </p>
          {errorMessage && (
            <p className="text-xs text-text-tertiary font-mono mt-3 p-2 bg-background-surface rounded-md">
              {errorMessage}
            </p>
          )}
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={props.resetError}>
            Try Again
          </Button>
          <Button onClick={handleReload}>
            <ArrowClockwiseIcon className="size-4" weight="regular" />
            Reload Page
          </Button>
        </div>
      </div>
    </div>
  );
}
