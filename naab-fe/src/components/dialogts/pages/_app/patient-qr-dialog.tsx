import { useCallback, useEffect, useRef, useState } from 'react';
import { CheckIcon, CopyIcon, QrCodeIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { CachedImage } from '@/components/common/cached-image';
import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import { Tooltip, TooltipPopup, TooltipTrigger } from '@/components/ui/tooltip';
import { writeClipboardText } from '@/utils/common/clipboard';
import { cn } from '@/utils/common/cn';
import { getPatientQrCodeUrl } from '@/utils/pages/patient-qr-code';

const COPIED_FEEDBACK_DURATION = 1500;

interface PatientQrDialogProps {
  open: boolean;
  linkToken: string | null;
  linkCode?: string | null;
  onOpenChange: (open: boolean) => void;
  onCopyLinkCode?: () => void;
}

export function PatientQrDialog(props: PatientQrDialogProps) {
  const { t } = useTranslation();
  const linkCode = props.linkCode;
  const onCopyLinkCode = props.onCopyLinkCode;
  const qrCodeUrl = getPatientQrCodeUrl(props.linkToken);
  const [isCopied, setIsCopied] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  const handleCopy = useCallback(() => {
    if (!linkCode) {
      return;
    }

    if (onCopyLinkCode) {
      onCopyLinkCode();
    } else {
      void writeClipboardText(linkCode).then((didCopy) => {
        if (didCopy) {
          toast.success(t('patientDetail.linkCode.copied'));
        }
      });
    }

    setIsCopied(true);
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    timeoutRef.current = setTimeout(() => {
      setIsCopied(false);
    }, COPIED_FEEDBACK_DURATION);
  }, [linkCode, onCopyLinkCode, t]);

  if (!qrCodeUrl) {
    return null;
  }

  return (
    <DialogWrapper
      open={props.open}
      onOpenChange={props.onOpenChange}
      title={t('patientDetail.linkCode.qrTitle')}
      icon={QrCodeIcon}
      hideFooter
      maxWidth="md:max-w-lg"
    >
      <div className="flex flex-col items-center gap-4 px-6 pb-6">
        <div className="bg-white p-4 rounded-xl">
          <CachedImage
            src={qrCodeUrl}
            alt={t('patientDetail.linkCode.qrTitle')}
            className="size-52"
          />
        </div>
        <p className="text-sm text-text-secondary text-center">
          {t('patientDetail.linkCode.qrDescription')}
        </p>
        {props.linkCode ? (
          <Tooltip>
            <TooltipTrigger
              render={
                <button
                  type="button"
                  onClick={handleCopy}
                  className={cn(
                    'inline-flex items-center gap-2 rounded-lg border px-4 py-2 font-mono text-sm transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40',
                    isCopied
                      ? 'bg-success/10 border-success/30 text-success'
                      : 'bg-background-surface border-border-default hover:bg-background-elevated hover:border-border-strong'
                  )}
                />
              }
            >
              {props.linkCode}
              {isCopied ? (
                <CheckIcon className="size-4" weight="bold" />
              ) : (
                <CopyIcon className="size-4" />
              )}
            </TooltipTrigger>
            <TooltipPopup>
              {isCopied
                ? t('common.copied')
                : t('patientDetail.linkCode.copyTooltip')}
            </TooltipPopup>
          </Tooltip>
        ) : null}
      </div>
    </DialogWrapper>
  );
}
