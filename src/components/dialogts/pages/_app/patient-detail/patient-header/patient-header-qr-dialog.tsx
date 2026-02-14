import { CopyIcon, QrCodeIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import { Button } from '@/components/ui/button';
import type { PatientHeaderHook } from '@/hooks/pages/_app/patient-detail/patient-header';

interface PatientHeaderQrDialogProps {
  patientHeader: PatientHeaderHook;
}

export function PatientHeaderQrDialog(props: PatientHeaderQrDialogProps) {
  const { t } = useTranslation();
  const patient = props.patientHeader.patient;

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
      maxWidth="sm:max-w-md"
    >
      <div className="flex flex-col items-center gap-4 px-6 pb-6">
        <div className="bg-white p-4 rounded-xl">
          <img
            src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(patient.linkToken)}`}
            alt={t('patientDetail.linkCode.qrTitle')}
            className="size-48"
          />
        </div>
        <p className="text-sm text-text-secondary text-center">
          {t('patientDetail.linkCode.qrDescription')}
        </p>
        {patient.linkCode && (
          <div className="flex items-center gap-2">
            <code className="bg-background-surface border border-border-default px-3 py-1.5 rounded-md text-sm font-mono">
              {patient.linkCode}
            </code>
            <Button
              variant="outline"
              size="equal"
              onClick={props.patientHeader.handleCopyLinkCode}
            >
              <CopyIcon className="size-4" />
            </Button>
          </div>
        )}
      </div>
    </DialogWrapper>
  );
}
