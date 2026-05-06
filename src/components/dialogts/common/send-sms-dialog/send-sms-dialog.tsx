import { useEffect, useState } from 'react';
import { ChatCircleDotsIcon, EyeIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import { IconButton } from '@/components/ui/icon-button';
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
  const title = sendSms.isBulk
    ? t('sendSms.bulkTitle', 'Send bulk message')
    : t('sendSms.title');

  if (!displayPayload) {
    return null;
  }

  return (
    <DialogWrapper
      open={sendSms.isOpen}
      onOpenChange={sendSms.handleOpenChange}
      title={title}
      icon={ChatCircleDotsIcon}
      confirmLabel={t('sendSms.send')}
      confirmVariant="primary"
      confirmDisabled={!sendSms.message.trim() || sendSms.isSending}
      onConfirm={sendSms.handleSend}
      maxWidth="md:max-w-[560px]"
    >
      <div className="flex flex-col gap-4 px-6">
        {sendSms.isBulk && (
          <p className="text-sm text-text-secondary">
            {t('sendSms.bulkRecipients', {
              count: sendSms.recipients.length,
              defaultValue: '{{count}} recipients selected'
            })}
          </p>
        )}
        <VariableTextarea
          value={sendSms.message}
          onChange={sendSms.setMessage}
          variables={sendSms.variables}
          previewValue={
            sendSms.isPreviewing ? sendSms.previewMessage : undefined
          }
          topEndAdornment={
            <IconButton
              type="button"
              icon={EyeIcon}
              iconProps={{ className: 'size-5', weight: 'duotone' }}
              variant={sendSms.isPreviewing ? 'secondary' : 'default'}
              size="iconMd"
              disabled={sendSms.isPreviewDisabled}
              title={t('sendSms.preview')}
              onPointerDown={sendSms.handlePreviewPointerDown}
              onPointerUp={sendSms.stopPreview}
              onPointerCancel={sendSms.stopPreview}
              onPointerLeave={sendSms.stopPreview}
              onKeyDown={sendSms.handlePreviewKeyDown}
              onKeyUp={sendSms.handlePreviewKeyUp}
            />
          }
          placeholder={t('sendSms.messagePlaceholder')}
          className="min-h-40 pe-12"
        />
      </div>
    </DialogWrapper>
  );
}
