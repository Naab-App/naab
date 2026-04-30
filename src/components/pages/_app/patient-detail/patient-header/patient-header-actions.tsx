import type { PriorityActionKey } from '@/@types/pages/_app/patient-detail/patient-header/patient-header-actions';
import {
  BellRingingIcon,
  CalendarPlusIcon,
  ChatCircleDotsIcon,
  DotsThreeVerticalIcon,
  FileArrowUpIcon,
  PencilSimpleIcon,
  PhoneIcon,
  UsersFourIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { IconButton } from '@/components/ui/icon-button';
import { Menu, MenuItem, MenuPopup, MenuTrigger } from '@/components/ui/menu';
import { Tooltip, TooltipPopup, TooltipTrigger } from '@/components/ui/tooltip';
import { COPY_CONTROL_TRANSITION_CLASSNAME } from '@/constants/common/copy-control';
import type { PatientHeaderHook } from '@/hooks/pages/_app/patient-detail/patient-header';
import { cn } from '@/utils/common/cn';

interface PatientHeaderActionsProps {
  patientHeader: PatientHeaderHook;
}

const MAX_VISIBLE_PRIORITY_ACTIONS = 2;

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
  const priorityActionKeys: PriorityActionKey[] = [];
  if (props.patientHeader.canCreateVisit) {
    priorityActionKeys.push('addVisit');
  }
  if (props.patientHeader.contactAction === 'call') {
    priorityActionKeys.push('call');
  }
  if (props.patientHeader.canUploadAttachments) {
    priorityActionKeys.push('uploadFiles');
  }
  const visiblePriorityActionKeys = new Set<PriorityActionKey>(
    priorityActionKeys.slice(0, MAX_VISIBLE_PRIORITY_ACTIONS)
  );
  const overflowPriorityActionKeys = priorityActionKeys.slice(
    MAX_VISIBLE_PRIORITY_ACTIONS
  );
  const showActionsMenu =
    overflowPriorityActionKeys.length > 0 ||
    props.patientHeader.hasPhone ||
    props.patientHeader.canEditPatient ||
    props.patientHeader.canManageFamily;

  return (
    <div className="relative z-10 flex shrink-0 items-center gap-2 self-center">
      {visiblePriorityActionKeys.has('addVisit') && (
        <Button
          variant="outline"
          size="equal"
          className="sm:w-auto sm:px-3"
          prefixIcon={CalendarPlusIcon}
          onClick={props.patientHeader.handleOpenCreateVisit}
        >
          <span className="hidden sm:inline">
            {t('patientDetail.addVisitAction')}
          </span>
        </Button>
      )}
      {visiblePriorityActionKeys.has('call') && (
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                variant={
                  props.patientHeader.isPhoneCopied ? 'success' : 'outline'
                }
                size="equal"
                className={cn(
                  'sm:w-auto sm:px-3',
                  COPY_CONTROL_TRANSITION_CLASSNAME
                )}
                prefixIcon={PhoneIcon}
                onPointerDown={props.patientHeader.handlePhoneCallPointerDown}
                onPointerCancel={
                  props.patientHeader.handlePhoneCallPointerCancel
                }
                onClick={props.patientHeader.handlePhoneCallClick}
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
      {visiblePriorityActionKeys.has('uploadFiles') && (
        <Button
          variant="outline"
          size="equal"
          className="sm:w-auto sm:px-3"
          prefixIcon={FileArrowUpIcon}
          onClick={props.patientHeader.openUploadDialog}
        >
          <span className="hidden sm:inline">
            {t('patientDetail.uploadFilesAction')}
          </span>
        </Button>
      )}
      {showActionsMenu && (
        <Menu onOpenChange={handleActionsMenuOpenChange}>
          <MenuTrigger
            render={
              <IconButton
                variant="outline"
                size="equal"
                icon={DotsThreeVerticalIcon}
                iconProps={{ className: 'size-5' }}
                tooltip={false}
              />
            }
          />
          <MenuPopup align="end" className="w-52">
            {overflowPriorityActionKeys.includes('addVisit') && (
              <MenuItem
                className="cursor-pointer"
                onClick={props.patientHeader.handleOpenCreateVisit}
              >
                <CalendarPlusIcon className="size-4" />
                {t('patientDetail.addVisitAction')}
              </MenuItem>
            )}
            {overflowPriorityActionKeys.includes('call') && (
              <MenuItem
                className="cursor-pointer"
                onPointerDown={props.patientHeader.handlePhoneCallPointerDown}
                onPointerCancel={
                  props.patientHeader.handlePhoneCallPointerCancel
                }
                onClick={props.patientHeader.handlePhoneCallClick}
              >
                <PhoneIcon className="size-4" />
                {t('patientDetail.callAction')}
              </MenuItem>
            )}
            {props.patientHeader.hasPhone && (
              <MenuItem
                className="cursor-pointer"
                onClick={props.patientHeader.handleOpenSendSmsDialog}
              >
                <ChatCircleDotsIcon className="size-4" />
                {t('patientDetail.smsAction')}
              </MenuItem>
            )}
            {overflowPriorityActionKeys.includes('uploadFiles') && (
              <MenuItem
                className="cursor-pointer"
                onClick={props.patientHeader.openUploadDialog}
              >
                <FileArrowUpIcon className="size-4" />
                {t('patientDetail.uploadFilesAction')}
              </MenuItem>
            )}
            {props.patientHeader.hasPhone && (
              <MenuItem
                className="cursor-pointer"
                onClick={props.patientHeader.handleSendVisitReminder}
              >
                <BellRingingIcon className="size-4" />
                {t('patientDetail.sendVisitReminderAction')}
              </MenuItem>
            )}
            {props.patientHeader.canEditPatient && (
              <MenuItem
                className="cursor-pointer"
                onClick={props.patientHeader.editPatientDialog.openDialog}
              >
                <PencilSimpleIcon className="size-4" />
                {t('patientDetail.edit')}
              </MenuItem>
            )}
            {props.patientHeader.canManageFamily && (
              <MenuItem
                className="cursor-pointer"
                onClick={props.patientHeader.openAddToFamilyDialog}
              >
                <UsersFourIcon className="size-4" />
                {patient.familyId
                  ? t('families.dialog.editTitle')
                  : t('families.action.addToFamily')}
              </MenuItem>
            )}
          </MenuPopup>
        </Menu>
      )}
    </div>
  );
}
