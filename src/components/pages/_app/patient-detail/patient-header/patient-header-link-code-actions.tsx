import {
  ArrowsClockwiseIcon,
  CopyIcon,
  LinkIcon,
  QrCodeIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipPopup, TooltipTrigger } from '@/components/ui/tooltip';
import type { PatientHeaderHook } from '@/hooks/pages/_app/patient-detail';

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
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              variant="outline"
              size="equal"
              onClick={props.patientHeader.openQrDialog}
            />
          }
        >
          <QrCodeIcon className="size-4" weight="duotone" />
        </TooltipTrigger>
        <TooltipPopup>{t('patientDetail.linkCode.showQr')}</TooltipPopup>
      </Tooltip>
      {props.patientHeader.canEditPatient && (
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                variant="outline"
                size="equal"
                onClick={props.patientHeader.handleRegenerateLink}
                disabled={props.patientHeader.regenerateLinkMutation.isPending}
              />
            }
          >
            <ArrowsClockwiseIcon
              className={`size-4 ${props.patientHeader.regenerateLinkMutation.isPending ? 'animate-spin' : ''}`}
              weight="bold"
            />
          </TooltipTrigger>
          <TooltipPopup>{t('patientDetail.linkCode.regenerate')}</TooltipPopup>
        </Tooltip>
      )}
    </div>
  );
}
