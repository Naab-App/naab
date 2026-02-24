import {
  DotsThreeVerticalIcon,
  FileArrowUpIcon,
  PencilSimpleIcon,
  PhoneIcon,
  TrashIcon,
  UsersFourIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Menu, MenuItem, MenuPopup, MenuTrigger } from '@/components/ui/menu';
import { Tooltip, TooltipPopup, TooltipTrigger } from '@/components/ui/tooltip';
import type { PatientHeaderHook } from '@/hooks/pages/_app/patient-detail/patient-header';

interface PatientHeaderActionsProps {
  patientHeader: PatientHeaderHook;
}

export function PatientHeaderActions(props: PatientHeaderActionsProps) {
  const { t } = useTranslation();
  const patient = props.patientHeader.patient;

  if (!patient) {
    return null;
  }

  const hasLinkCode = !!patient.linkCode;
  const handleActionsMenuOpenChange = (open: boolean) => {
    if (!open || !hasLinkCode) {
      return;
    }
    void props.patientHeader.prefetchQrDialog();
  };

  return (
    <div className="flex items-center gap-2 self-center">
      {props.patientHeader.contactAction === 'call' && (
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                variant="outline"
                size="equal"
                className="sm:w-auto sm:px-3"
                prefixIcon={PhoneIcon}
                onClick={props.patientHeader.handleContactAction}
              />
            }
          >
            <span className="hidden sm:inline">
              {t('patientDetail.callAction')}
            </span>
          </TooltipTrigger>
          <TooltipPopup>
            <span dir="ltr">{props.patientHeader.patientPhone}</span>
          </TooltipPopup>
        </Tooltip>
      )}
      {props.patientHeader.canUploadAttachments && (
        <Button
          variant="outline"
          size="equal"
          className="sm:w-auto sm:px-3 max-md:hidden"
          prefixIcon={FileArrowUpIcon}
          onClick={props.patientHeader.openUploadDialog}
        >
          <span className="hidden sm:inline">
            {t('patientDetail.uploadFilesAction')}
          </span>
        </Button>
      )}
      <Menu onOpenChange={handleActionsMenuOpenChange}>
        <MenuTrigger render={<Button variant="outline" size="equal" />}>
          <DotsThreeVerticalIcon className="size-5" />
        </MenuTrigger>
        <MenuPopup align="end" className="w-52">
          {/* {props.patientHeader.hasPhone && (
            <MenuItem
              className="cursor-pointer"
              onClick={props.patientHeader.handleOpenSendSmsDialog}
            >
              <ChatCircleDotsIcon className="size-4" />
              {t('patientDetail.smsAction')}
            </MenuItem>
          )}
          {props.patientHeader.hasPhone && (
            <MenuItem
              className="cursor-pointer"
              onClick={props.patientHeader.handleSendVisitReminder}
            >
              <BellRingingIcon className="size-4" />
              {t('patientDetail.sendVisitReminder')}
            </MenuItem>
          )}
          {hasLinkCode && (
            <>
              <MenuItem
                className="cursor-pointer"
                onClick={props.patientHeader.openQrDialog}
              >
                <QrCodeIcon className="size-4" />
                {t('patientDetail.linkCode.showQr')}
              </MenuItem>
              <MenuItem
                className="cursor-pointer"
                onClick={props.patientHeader.handleCopyLinkCode}
              >
                <CopyIcon className="size-4" />
                {t('patientDetail.linkCode.copyInviteCode')}
              </MenuItem>
            </>
          )} */}
          <MenuItem
            className="cursor-pointer"
            onClick={props.patientHeader.openAddToFamilyDialog}
          >
            <UsersFourIcon className="size-4" />
            {t('families.action.addToFamily')}
          </MenuItem>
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
    </div>
  );
}
