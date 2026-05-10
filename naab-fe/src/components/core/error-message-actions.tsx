import {
  type MouseEvent,
  useCallback,
  useEffect,
  useRef,
  useState
} from 'react';
import { CheckIcon, CopyIcon, WhatsappLogoIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import {
  IconButton,
  IconButtonTooltipGroup
} from '@/components/ui/icon-button';
import { buildClientEnvironmentSummary } from '@/utils/common/client-environment-summary';
import { writeClipboardText } from '@/utils/common/clipboard';
import { openWhatsAppWithText } from '@/utils/common/whatsapp';

const COPIED_FEEDBACK_DURATION_MS = 1500;

interface ErrorMessageActionsProps {
  message: string;
}

export function ErrorMessageActions(props: ErrorMessageActionsProps) {
  const { t, i18n } = useTranslation();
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
        const didCopy = await writeClipboardText(props.message);
        if (!didCopy) return;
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

  const handleWhatsApp = useCallback(
    (event: MouseEvent<HTMLButtonElement>) => {
      event.preventDefault();
      event.stopPropagation();
      const locale = i18n.resolvedLanguage ?? i18n.language;
      const summary = buildClientEnvironmentSummary(locale, i18n.language);
      const body = t('errors.route.whatsappErrorReport', {
        error: props.message,
        ...summary
      });
      openWhatsAppWithText(body);
    },
    [props.message, t, i18n]
  );

  return (
    <div className="pointer-events-none absolute inset-0 z-[1] flex items-start justify-end p-1.5">
      <div className="pointer-events-auto flex flex-row items-center gap-0.5">
        <IconButtonTooltipGroup>
          <IconButton
            type="button"
            variant="ghost"
            size="iconXs"
            className="text-text-tertiary hover:bg-background-elevated hover:text-text-primary"
            onClick={handleWhatsApp}
            icon={WhatsappLogoIcon}
            iconProps={{ className: 'size-4', weight: 'regular' }}
            tooltip={t('errors.route.shareWhatsApp')}
          />
          <IconButton
            type="button"
            variant="ghost"
            size="iconXs"
            className="text-text-tertiary hover:bg-background-elevated hover:text-text-primary"
            onClick={handleCopy}
            icon={isCopied ? CheckIcon : CopyIcon}
            iconProps={{
              className: 'size-4',
              weight: isCopied ? 'bold' : undefined
            }}
            tooltip={t('common.copy')}
          />
        </IconButtonTooltipGroup>
      </div>
    </div>
  );
}
