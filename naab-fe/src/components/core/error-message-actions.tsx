import { CopyIcon, WhatsappLogoIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import {
  IconButton,
  IconButtonTooltipGroup
} from '@/components/ui/icon-button';
import { buildClientEnvironmentSummary } from '@/utils/common/client-environment-summary';
import { writeClipboardText } from '@/utils/common/clipboard';
import { openWhatsAppWithText } from '@/utils/common/whatsapp';

interface ErrorMessageActionsProps {
  message: string;
}

const ACTION_BUTTON_CLASSNAME =
  'text-text-tertiary hover:bg-background-elevated hover:text-text-primary';

export function ErrorMessageActions(props: ErrorMessageActionsProps) {
  const { t, i18n } = useTranslation();

  async function handleCopy() {
    const didCopy = await writeClipboardText(props.message);
    if (!didCopy) return;
    toast.success(t('toast.success.copied'));
  }

  function handleWhatsApp() {
    const locale = i18n.resolvedLanguage ?? i18n.language;
    openWhatsAppWithText(
      t('errors.route.whatsappErrorReport', {
        error: props.message,
        ...buildClientEnvironmentSummary(locale, i18n.language)
      })
    );
  }

  return (
    <div className="absolute end-1.5 top-1.5 z-[1] flex gap-0.5">
      <IconButtonTooltipGroup>
        <IconButton
          type="button"
          variant="ghost"
          size="iconXs"
          className={ACTION_BUTTON_CLASSNAME}
          onClick={handleWhatsApp}
          icon={WhatsappLogoIcon}
          iconProps={{ className: 'size-4', weight: 'regular' }}
          tooltip={t('errors.route.shareWhatsApp')}
        />
        <IconButton
          type="button"
          variant="ghost"
          size="iconXs"
          className={ACTION_BUTTON_CLASSNAME}
          onClick={handleCopy}
          icon={CopyIcon}
          iconProps={{ className: 'size-4' }}
          tooltip={t('common.copy')}
        />
      </IconButtonTooltipGroup>
    </div>
  );
}
