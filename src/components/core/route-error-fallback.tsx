import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent
} from 'react';
import { captureException } from '@/integrations/sentry/facade';
import {
  ArrowClockwiseIcon,
  CheckIcon,
  CopyIcon,
  ToothIcon
} from '@phosphor-icons/react';
import { useRouter } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import { getTextDirection } from '@/lib/text-direction';
import { useConnectionStore } from '@/stores/connection';

const COPIED_FEEDBACK_DURATION_MS = 1500;

interface HttpError extends Error {
  status?: number;
}

interface RouteErrorFallbackProps {
  error?: Error;
}

function isRateLimitError(error?: Error): boolean {
  if ((error as HttpError)?.status === 429) return true;
  if (error?.name === 'AbortError' && error.message.includes('rate limit'))
    return true;

  return false;
}

function RouteErrorMessage(props: { message: string }) {
  const { t } = useTranslation();
  const [isCopied, setIsCopied] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  const handleCopy = useCallback(
    async (event: MouseEvent<HTMLButtonElement>) => {
      event.preventDefault();
      event.stopPropagation();
      try {
        await navigator.clipboard.writeText(props.message);
        toast.success(t('toast.success.copied'));
        setIsCopied(true);
        if (timeoutRef.current) {
          clearTimeout(timeoutRef.current);
        }
        timeoutRef.current = setTimeout(() => {
          setIsCopied(false);
        }, COPIED_FEEDBACK_DURATION_MS);
      } catch {
        void 0;
      }
    },
    [props.message, t]
  );

  return (
    <div
      dir={getTextDirection(props.message)}
      className="relative mt-3 w-full min-w-0 self-stretch rounded-md bg-background-surface p-3 pe-11"
    >
      <div className="pointer-events-none absolute inset-0 z-[1] flex items-start justify-end p-1.5">
        <div className="pointer-events-auto">
          <Button
            type="button"
            variant="ghost"
            size="iconXs"
            className="text-text-tertiary hover:bg-background-elevated hover:text-text-primary"
            onClick={handleCopy}
            aria-label={isCopied ? t('common.copied') : t('common.copy')}
          >
            {isCopied ? (
              <CheckIcon className="size-4" weight="bold" />
            ) : (
              <CopyIcon className="size-4" />
            )}
          </Button>
        </div>
      </div>
      <p className="m-0 text-start font-mono text-xs text-text-tertiary whitespace-pre-wrap wrap-break-word">
        {props.message}
      </p>
    </div>
  );
}

export function RouteErrorFallback(props: RouteErrorFallbackProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const connectionIssue = useConnectionStore((state) => state.issue);

  const isLogoutAbort =
    props.error?.name === 'AbortError' &&
    props.error.message.includes('during logout');

  const isConnectionOverlayActive =
    connectionIssue === 'backend-down' || connectionIssue === 'offline';

  useEffect(() => {
    if (!isLogoutAbort) {
      return;
    }

    void router.navigate({ to: '/sign-in', replace: true });
  }, [isLogoutAbort, router]);

  useEffect(() => {
    if (
      props.error &&
      !isLogoutAbort &&
      !isConnectionOverlayActive &&
      !isRateLimitError(props.error)
    ) {
      captureException(props.error, { source: 'route_error_fallback' });
    }
  }, [props.error, isLogoutAbort, isConnectionOverlayActive]);

  if (
    isLogoutAbort ||
    isConnectionOverlayActive ||
    isRateLimitError(props.error)
  ) {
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
            <RouteErrorMessage message={props.error.message} />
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
