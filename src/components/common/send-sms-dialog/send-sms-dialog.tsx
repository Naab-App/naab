import { ChatCircleDotsIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { DialogWrapper } from '@/components/common/dialog-wrapper';
import { VariableTextarea } from '@/components/ui/variable-textarea';
import { useSendSmsDialog } from '@/hooks/common/send-sms-dialog';

export function SendSmsDialog() {
  const { t } = useTranslation();
  const sendSms = useSendSmsDialog();

  if (!sendSms.payload) {
    return null;
  }

  return (
    <DialogWrapper
      open={sendSms.isOpen}
      onOpenChange={sendSms.handleOpenChange}
      title={t('sendSms.title', 'Send SMS')}
      icon={ChatCircleDotsIcon}
      cancelLabel={t('sendSms.cancel', 'Cancel')}
      confirmLabel={t('sendSms.send', 'Send Message')}
      confirmVariant="primary"
      confirmDisabled={!sendSms.message.trim()}
      onConfirm={sendSms.handleSend}
      maxWidth="md:max-w-[560px]"
    >
      <div className="flex flex-col gap-4 px-6 py-1">
        <VariableTextarea
          value={sendSms.message}
          onChange={sendSms.setMessage}
          variables={sendSms.variables}
          placeholder={t('sendSms.messagePlaceholder', 'Type your message...')}
        />
      </div>
    </DialogWrapper>
  );
}
