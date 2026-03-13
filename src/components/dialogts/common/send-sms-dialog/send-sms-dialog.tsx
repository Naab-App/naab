import { useEffect, useState } from 'react';
import { ChatCircleDotsIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import { VariableTextarea } from '@/components/ui/variable-textarea';
import { useSendSmsDialog } from '@/hooks/common/send-sms-dialog';

export function SendSmsDialog() {
  const { t } = useTranslation();
  const sendSms = useSendSmsDialog();
  const [lastPayload, setLastPayload] = useState(sendSms.payload);

  useEffect(() => {
    if (sendSms.payload) {
      setLastPayload(sendSms.payload);
    }
  }, [sendSms.payload]);

  const displayPayload = sendSms.payload ?? lastPayload;

  if (!displayPayload) {
    return null;
  }

  return (
    <DialogWrapper
      open={sendSms.isOpen}
      onOpenChange={sendSms.handleOpenChange}
      title={t('sendSms.title')}
      icon={ChatCircleDotsIcon}
      cancelLabel={t('sendSms.cancel')}
      confirmLabel={t('sendSms.send')}
      confirmVariant="primary"
      confirmDisabled={!sendSms.message.trim()}
      onConfirm={sendSms.handleSend}
      maxWidth="md:max-w-[560px]"
    >
      <div className="flex flex-col gap-4 px-6">
        <VariableTextarea
          value={sendSms.message}
          onChange={sendSms.setMessage}
          variables={sendSms.variables}
          placeholder={t('sendSms.messagePlaceholder')}
        />
      </div>
    </DialogWrapper>
  );
}
