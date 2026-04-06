import {
  type MouseEvent,
  useCallback,
  useEffect,
  useRef,
  useState
} from 'react';
import { getTextDirection } from '@/lib/text-direction';
import {
  ArrowClockwiseIcon,
  CheckIcon,
  CopyIcon,
  WarningOctagonIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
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

const COPIED_FEEDBACK_DURATION_MS = 1500;

function SentryErrorCopyBlock(props: { message: string }) {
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
      className="relative w-full min-w-0 rounded-2xl border border-border-default bg-background-surface p-3 pe-11 text-start font-mono text-xs leading-5 text-text-secondary whitespace-pre-wrap wrap-break-word"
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
