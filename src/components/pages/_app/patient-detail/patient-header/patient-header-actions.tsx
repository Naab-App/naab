import {
  ChatCircleDotsIcon,
  DotsThreeVerticalIcon,
  EnvelopeSimpleIcon,
  FileArrowUpIcon,
  PencilSimpleIcon,
  PhoneIcon,
  TrashIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { Menu, MenuItem, MenuPopup, MenuTrigger } from '@/components/ui/menu';
import { Tooltip, TooltipPopup, TooltipTrigger } from '@/components/ui/tooltip';
import type { PatientHeaderHook } from '@/hooks/pages/_app/patient-detail';

import { PatientHeaderLinkCodeActions } from './patient-header-link-code-actions';

interface PatientHeaderActionsProps {
  patientHeader: PatientHeaderHook;
}

export function PatientHeaderActions(props: PatientHeaderActionsProps) {
  const { t } = useTranslation();

  if (!props.patientHeader.patient) {
    return null;
  }

  return (
    <div className="flex items-center gap-2 self-end sm:self-auto">
      <PatientHeaderLinkCodeActions patientHeader={props.patientHeader} />
      {props.patientHeader.contactAction && (
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                variant="outline"
                size="equal"
                className="sm:w-auto sm:px-3"
                onClick={props.patientHeader.handleContactAction}
              />
            }
          >
            {props.patientHeader.contactAction === 'call' ? (
              <>
                <PhoneIcon className="size-5" weight="duotone" />
                <span className="hidden sm:inline">
                  {t('patientDetail.callAction')}
                </span>
              </>
            ) : (
              <>
                <EnvelopeSimpleIcon className="size-5" weight="duotone" />
                <span className="hidden sm:inline">
                  {t('patientDetail.emailAction')}
                </span>
              </>
            )}
          </TooltipTrigger>
          <TooltipPopup>
            <span dir="ltr">
              {props.patientHeader.contactAction === 'call'
                ? props.patientHeader.patientPhone
                : props.patientHeader.patientEmail}
            </span>
          </TooltipPopup>
        </Tooltip>
      )}
      {props.patientHeader.hasPhone && (
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                variant="outline"
                size="equal"
                className="sm:w-auto sm:px-3"
                onClick={props.patientHeader.handleOpenSendSmsDialog}
              />
            }
          >
            <ChatCircleDotsIcon className="size-5" weight="duotone" />
            <span className="hidden sm:inline">
              {t('patientDetail.smsAction', 'Send SMS')}
            </span>
          </TooltipTrigger>
          <TooltipPopup>{t('sendSms.title', 'Send SMS')}</TooltipPopup>
        </Tooltip>
      )}
      {props.patientHeader.canUploadAttachments && (
        <Button
          variant="outline"
          size="equal"
          className="sm:w-auto sm:px-3"
          onClick={props.patientHeader.openUploadDialog}
        >
          <FileArrowUpIcon className="size-5" weight="duotone" />
          <span className="hidden sm:inline">
            {t('patientDetail.uploadFilesAction')}
          </span>
        </Button>
      )}
      {props.patientHeader.showActionsMenu && (
        <Menu>
          <MenuTrigger render={<Button variant="outline" size="equal" />}>
            <DotsThreeVerticalIcon className="size-5" />
          </MenuTrigger>
          <MenuPopup align="end" className="w-48">
            {props.patientHeader.canEditPatient && (
              <MenuItem
                className="cursor-pointer"
                onClick={props.patientHeader.editPatientDialog.openDialog}
              >
                <PencilSimpleIcon className="size-4" />
                {t('patientDetail.edit')}
              </MenuItem>
            )}
            {props.patientHeader.canDeletePatient && (
              <MenuItem
                className="cursor-pointer text-error"
                variant="destructive"
                disabled={props.patientHeader.patientDetail.isDeletingPatient}
                onClick={props.patientHeader.openDeletePatientDialog}
              >
                <TrashIcon className="size-4" />
                {t('patientDetail.delete')}
              </MenuItem>
            )}
          </MenuPopup>
        </Menu>
      )}
    </div>
  );
}
