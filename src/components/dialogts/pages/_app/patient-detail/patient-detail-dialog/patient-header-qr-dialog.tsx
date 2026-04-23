import { useCallback, useEffect, useRef, useState } from 'react';
import { CheckIcon, CopyIcon, QrCodeIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { CachedImage } from '@/components/common/cached-image';
import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import { Tooltip, TooltipPopup, TooltipTrigger } from '@/components/ui/tooltip';
import type { PatientHeaderHook } from '@/hooks/pages/_app/patient-detail/patient-header';
import { cn } from '@/utils/common/cn';

const COPIED_FEEDBACK_DURATION = 1500;

interface PatientHeaderQrDialogProps {
  patientHeader: PatientHeaderHook;
}

export function PatientHeaderQrDialog(props: PatientHeaderQrDialogProps) {
  const { t } = useTranslation();
  const patient = props.patientHeader.patient;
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
    props.patientHeader.handleCopyLinkCode();
    setIsCopied(true);
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    timeoutRef.current = setTimeout(() => {
      setIsCopied(false);
    }, COPIED_FEEDBACK_DURATION);
  }, [props.patientHeader]);

  if (!patient?.linkToken) {
    return null;
  }

  return (
    <DialogWrapper
      open={props.patientHeader.isQrDialogOpen}
      onOpenChange={props.patientHeader.handleQrDialogOpenChange}
      title={t('patientDetail.linkCode.qrTitle')}
      icon={QrCodeIcon}
      hideFooter
      maxWidth="md:max-w-lg"
    >
      <div className="flex flex-col items-center gap-4 px-6 pb-6">
        <div className="bg-white p-4 rounded-xl">
          <CachedImage
            src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(patient.linkToken)}`}
            alt={t('patientDetail.linkCode.qrTitle')}
            className="size-52"
          />
        </div>
        <p className="text-sm text-text-secondary text-center">
          {t('patientDetail.linkCode.qrDescription')}
        </p>
        {patient.linkCode && (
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
                  aria-label={
                    isCopied
                      ? t('common.copied')
                      : t('patientDetail.linkCode.copyTooltip')
                  }
                />
              }
            >
              {patient.linkCode}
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
        )}
      </div>
    </DialogWrapper>
  );
}
