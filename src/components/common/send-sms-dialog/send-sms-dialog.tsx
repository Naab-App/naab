import { ChatCircleDotsIcon, PhoneIcon } from '@phosphor-icons/react';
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
      description={t(
        'sendSms.description',
        'Send a text message to the patient'
      )}
      icon={ChatCircleDotsIcon}
      cancelLabel={t('sendSms.cancel', 'Cancel')}
      confirmLabel={t('sendSms.send', 'Send Message')}
      confirmVariant="primary"
      confirmDisabled={!sendSms.message.trim()}
      onConfirm={sendSms.handleSend}
      maxWidth="md:max-w-[560px]"
    >
      <div className="flex flex-col gap-4 px-6 py-4">
        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-text-primary">
            {t('sendSms.recipientLabel', 'Recipient')}
          </span>
          <div className="flex items-center gap-2 rounded-lg border border-border-default bg-background-surface px-3 py-2">
            <PhoneIcon
              size={16}
              weight="duotone"
              className="shrink-0 text-text-tertiary"
            />
            <span className="text-sm font-medium text-text-primary">
              {sendSms.payload.patientName}
            </span>
            <span className="text-sm text-text-tertiary" dir="ltr">
              {sendSms.payload.patientPhone}
            </span>
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-text-primary">
            {t('sendSms.messageLabel', 'Message')}
          </span>
          <VariableTextarea
            value={sendSms.message}
            onChange={sendSms.setMessage}
            variables={sendSms.variables}
            placeholder={t(
              'sendSms.messagePlaceholder',
              'Type your message...'
            )}
          />
        </div>
      </div>
    </DialogWrapper>
  );
}
