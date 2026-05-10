import {
  ArrowsClockwiseIcon,
  CopyIcon,
  LinkIcon,
  QrCodeIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { IconButton } from '@/components/ui/icon-button';
import { Tooltip, TooltipPopup, TooltipTrigger } from '@/components/ui/tooltip';
import type { PatientHeaderHook } from '@/hooks/pages/_app/patient-detail/patient-header';

interface PatientHeaderLinkCodeActionsProps {
  patientHeader: PatientHeaderHook;
}

export function PatientHeaderLinkCodeActions(
  props: PatientHeaderLinkCodeActionsProps
) {
  const { t } = useTranslation();
  const patient = props.patientHeader.patient;

  if (!patient?.linkCode) {
    return null;
  }

  return (
    <div className="flex items-center gap-1.5">
      <Badge
        variant={patient.userId ? 'default' : 'secondary'}
        className="gap-1"
      >
        <LinkIcon className="size-3.5" weight="bold" />
        {patient.userId
          ? t('patientDetail.linkCode.linked')
          : t('patientDetail.linkCode.unlinked')}
      </Badge>
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              variant="outline"
              size="equal"
              className="h-8 w-auto px-2 gap-1.5 text-xs font-mono"
              onClick={props.patientHeader.handleCopyLinkCode}
            />
          }
        >
          <CopyIcon className="size-3.5" />
          {patient.linkCode}
        </TooltipTrigger>
        <TooltipPopup>{t('patientDetail.linkCode.copyTooltip')}</TooltipPopup>
      </Tooltip>
      <IconButton
        variant="outline"
        size="equal"
        icon={QrCodeIcon}
        iconProps={{ className: 'size-4', weight: 'duotone' }}
        tooltip={t('patientDetail.linkCode.showQr')}
        onClick={props.patientHeader.openQrDialog}
      />
      {props.patientHeader.canEditPatient && (
        <IconButton
          variant="outline"
          size="equal"
          icon={ArrowsClockwiseIcon}
          iconProps={{
            className: `size-4 ${props.patientHeader.regenerateLinkMutation.isPending ? 'animate-spin' : ''}`,
            weight: 'bold'
          }}
          tooltip={t('patientDetail.linkCode.regenerate')}
          onClick={props.patientHeader.handleRegenerateLink}
          disabled={props.patientHeader.regenerateLinkMutation.isPending}
        />
      )}
    </div>
  );
}
